import Link from "next/link";
import { and, desc, eq, inArray, like, or, sql, type SQL } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/db";
import { orderItems, orders } from "@/db/schema";
import { formatINR } from "@/lib/money";
import { formatPhone, normalizePhone } from "@/lib/india";
import { readSetting } from "@/lib/data";
import { addressText, toWaContext } from "@/lib/orders";
import { eventText, waLink } from "@/lib/whatsapp";
import { Empty, PageHeader, PayBadge, StatusBadge, ago, requestTime, fmtDateTime } from "@/components/admin/ui";
import { SubmitButton } from "@/components/admin/forms";
import { codAction } from "../actions/orders";

export const metadata = { title: "Orders" };

const TABS = [
  { key: "confirm", label: "To confirm", where: sql`${orders.status} = 'awaiting_confirmation'` },
  { key: "ship", label: "To ship", where: sql`${orders.status} IN ('confirmed','packed')` },
  { key: "shipped", label: "Shipped", where: sql`${orders.status} = 'shipped'` },
  { key: "delivered", label: "Delivered", where: sql`${orders.status} = 'delivered'` },
  { key: "cancelled", label: "Cancelled / RTO", where: sql`${orders.status} IN ('cancelled','rto')` },
  { key: "unpaid", label: "Payment pending", where: sql`${orders.status} = 'pending_payment'` },
  { key: "all", label: "All", where: undefined },
] as const;

export default async function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  await connection();
  const sp = await searchParams;
  const tabKey = typeof sp.tab === "string" ? sp.tab : "confirm";
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const tab = TABS.find((t) => t.key === tabKey) ?? TABS[0];

  const conds: SQL[] = [];
  if (q) {
    const phone = normalizePhone(q);
    conds.push(or(eq(orders.orderNumber, q.toUpperCase()), phone ? eq(orders.phone, phone) : like(orders.name, `%${q}%`))!);
  } else if (tab.where) conds.push(tab.where);

  const oldestFirst = tab.key === "confirm" || tab.key === "ship";
  const [rows, counts, commerce] = await Promise.all([
    db.select().from(orders).where(conds.length ? and(...conds) : undefined).orderBy(oldestFirst ? orders.createdAt : desc(orders.createdAt)).limit(200),
    db.select({ s: orders.status, n: sql<number>`count(*)` }).from(orders).groupBy(orders.status),
    readSetting("commerce"),
  ]);
  const n = (...s: string[]) => counts.filter((c) => s.includes(c.s)).reduce((a, c) => a + Number(c.n), 0);
  const badge: Record<string, number> = { confirm: n("awaiting_confirmation"), ship: n("confirmed", "packed"), shipped: n("shipped"), unpaid: n("pending_payment") };
  const items = rows.length ? await db.select().from(orderItems).where(inArray(orderItems.orderId, rows.map((r) => r.id))) : [];
  const now = requestTime();
  const showCod = tab.key === "confirm" && !q;

  return (
    <>
      <PageHeader title="Orders" subtitle={showCod ? "COD orders waiting for confirmation, oldest first. Customers can also confirm themselves from the WhatsApp link." : undefined}>
        <form className="flex gap-2">
          <input name="q" defaultValue={q} placeholder="Order no., phone or name" className="a-input w-56" />
          <button className="a-btn-ghost">Search</button>
        </form>
      </PageHeader>

      <nav className="-mx-4 mb-4 flex gap-1 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {TABS.map((t) => (
          <Link key={t.key} href={`/admin/orders?tab=${t.key}`} className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-semibold ${t.key === tab.key && !q ? "bg-slate-900 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"}`}>
            {t.label}
            {badge[t.key] ? <span className="ml-1.5 opacity-70">{badge[t.key]}</span> : null}
          </Link>
        ))}
      </nav>

      {!rows.length && <Empty>{q ? "No orders match your search." : "Nothing here right now. 🎉"}</Empty>}

      {showCod ? (
        <div className="grid gap-3 xl:grid-cols-2">
          {rows.map((o) => {
            const full = { ...o, items: items.filter((i) => i.orderId === o.id) };
            const hours = (now - o.createdAt.getTime()) / 36e5;
            const late = hours >= commerce.codConfirmCallAfterHours;
            const wa = waLink(o.phone, eventText("cod_confirmation", toWaContext(full)));
            return (
              <article key={o.id} className={`a-card p-4 ${late ? "ring-2 ring-amber-300" : ""}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/admin/orders/${o.id}`} className="font-mono font-bold text-brand">{o.orderNumber}</Link>
                  <span className="text-xs text-slate-500">{ago(o.createdAt, now)}</span>
                  {late && <span className="rounded bg-amber-100 px-1.5 text-[11px] font-bold text-amber-800">CALL NOW</span>}
                  <span className="ml-auto text-lg font-bold">{formatINR(o.total)}</span>
                </div>
                <p className="mt-2 text-sm font-semibold">{o.name} · <a href={`tel:+91${o.phone}`} className="text-brand">{formatPhone(o.phone)}</a></p>
                <p className="text-sm text-slate-600">{addressText(o.address)}</p>
                <p className="mt-1 text-sm text-slate-500">{full.items.map((i) => `${i.productName} ${i.variantLabel} × ${i.quantity}`).join(", ")}</p>
                {o.callAttempts > 0 && (
                  <p className={`mt-1 text-xs font-semibold ${o.callAttempts >= commerce.maxCallAttempts ? "text-red-600" : "text-slate-500"}`}>
                    {o.callAttempts} call attempt{o.callAttempts > 1 ? "s" : ""}{o.callAttempts >= commerce.maxCallAttempts ? " — consider cancelling" : ""}
                  </p>
                )}
                <form action={codAction} className="mt-3 flex flex-wrap gap-2">
                  <input type="hidden" name="orderId" value={o.id} />
                  <button name="what" value="confirm" className="a-btn-primary">✓ Confirm</button>
                  <a href={`tel:+91${o.phone}`} className="a-btn-ghost">Call</a>
                  <a href={wa} target="_blank" rel="noopener" className="a-btn-ghost text-green-700">WhatsApp</a>
                  <button name="what" value="no_answer" className="a-btn-ghost">Not reachable</button>
                  <SubmitButton name="what" value="cancel" className="a-btn-ghost text-red-600" confirm={`Cancel order ${o.orderNumber}?`}>Cancel</SubmitButton>
                </form>
              </article>
            );
          })}
        </div>
      ) : rows.length > 0 ? (
        <div className="a-card overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Order</th>
                <th className="px-4 py-2.5">Customer</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Payment</th>
                <th className="px-4 py-2.5 text-right">Total</th>
                <th className="px-4 py-2.5">Placed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((o) => (
                <tr key={o.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5"><Link href={`/admin/orders/${o.id}`} className="font-mono font-semibold text-brand">{o.orderNumber}</Link></td>
                  <td className="px-4 py-2.5">
                    <div className="font-medium">{o.name}</div>
                    <div className="text-xs text-slate-500">{formatPhone(o.phone)} · {o.address.city}</div>
                  </td>
                  <td className="px-4 py-2.5"><StatusBadge status={o.status} />{o.awb && <div className="mt-0.5 text-xs text-slate-500">{o.awb}</div>}</td>
                  <td className="px-4 py-2.5"><PayBadge method={o.paymentMethod} status={o.paymentStatus} /></td>
                  <td className="px-4 py-2.5 text-right font-semibold">{formatINR(o.total)}</td>
                  <td className="px-4 py-2.5 text-xs text-slate-500">{fmtDateTime(o.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </>
  );
}
