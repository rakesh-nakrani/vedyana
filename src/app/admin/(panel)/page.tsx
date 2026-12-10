import Link from "next/link";
import { desc, eq, gte, sql } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/db";
import { orders, products } from "@/db/schema";
import { formatINR } from "@/lib/money";
import { razorpayConfigured } from "@/lib/razorpay";
import { shiprocketConfigured } from "@/lib/shiprocket";
import { whatsappProvider } from "@/lib/whatsapp";
import { readSetting } from "@/lib/data";
import { PageHeader, PayBadge, StatusBadge, ago, requestTime } from "@/components/admin/ui";

export const metadata = { title: "Dashboard" };

export default async function Dashboard() {
  await connection();
  const now = requestTime();
  // midnight in India (IST = UTC+5:30)
  const ist = new Date(now + 330 * 60000);
  ist.setUTCHours(0, 0, 0, 0);
  const since = new Date(ist.getTime() - 330 * 60000);
  const d30 = new Date(now - 30 * 864e5);

  const valid = sql`${orders.status} NOT IN ('cancelled','pending_payment')`;
  const [today, month, byStatus, recent, missingHsn, commerce] = await Promise.all([
    db.select({ n: sql<number>`count(*)`, v: sql<number>`coalesce(sum(${orders.total}),0)` }).from(orders).where(sql`${gte(orders.createdAt, since)} AND ${valid}`),
    db.select({ n: sql<number>`count(*)`, v: sql<number>`coalesce(sum(${orders.total}),0)`, cod: sql<number>`sum(${orders.paymentMethod} = 'cod')` }).from(orders).where(sql`${gte(orders.createdAt, d30)} AND ${valid}`),
    db.select({ s: orders.status, n: sql<number>`count(*)` }).from(orders).groupBy(orders.status),
    db.select().from(orders).orderBy(desc(orders.createdAt)).limit(8),
    db.select({ n: sql<number>`count(*)` }).from(products).where(eq(products.hsnCode, "")),
    readSetting("commerce"),
  ]);
  const count = (s: string) => Number(byStatus.find((r) => r.s === s)?.n ?? 0);
  const m = month[0];
  const codShare = Number(m.n) ? Math.round((Number(m.cod) / Number(m.n)) * 100) : 0;

  const warnings: { text: string; href: string }[] = [];
  if (!razorpayConfigured()) warnings.push({ text: "Razorpay keys are missing, so online payment is off. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.", href: "/admin/settings" });
  if (whatsappProvider() === "none") warnings.push({ text: "WhatsApp automation is not connected. Messages are only logged; use the WhatsApp buttons on each order.", href: "/admin/settings" });
  if (!shiprocketConfigured()) warnings.push({ text: "Shiprocket is not connected. You can still paste AWB numbers by hand.", href: "/admin/settings" });
  if (Number(missingHsn[0].n)) warnings.push({ text: "A product has no HSN code. GST invoices need it — ask your CA and add it.", href: "/admin/products" });

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Today at a glance" />
      {warnings.length > 0 && (
        <div className="mb-5 space-y-2">
          {warnings.map((w) => (
            <Link key={w.text} href={w.href} className="block rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900 hover:bg-amber-100">⚠ {w.text}</Link>
          ))}
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Orders today" value={String(today[0].n)} sub={formatINR(Number(today[0].v))} />
        <Stat label="Last 30 days" value={String(m.n)} sub={formatINR(Number(m.v))} />
        <Stat label="COD share (30d)" value={`${codShare}%`} sub="of valid orders" />
        <Stat label="Delivered / RTO" value={`${count("delivered")} / ${count("rto")}`} sub="all time" />
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <Action href="/admin/orders?tab=confirm" n={count("awaiting_confirmation")} label="COD orders to confirm" tone="amber" hint={`Call if not confirmed in ${commerce.codConfirmCallAfterHours}h`} />
        <Action href="/admin/orders?tab=ship" n={count("confirmed") + count("packed")} label="Orders to pack & ship" tone="blue" hint="Push to Shiprocket" />
        <Action href="/admin/orders?tab=shipped" n={count("shipped")} label="In transit" tone="violet" hint="Updates come from Shiprocket" />
      </div>

      <section className="a-card mt-6 overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <h2 className="text-sm font-bold">Recent orders</h2>
          <Link href="/admin/orders?tab=all" className="text-sm font-semibold text-brand">View all</Link>
        </div>
        <ul className="divide-y divide-slate-100">
          {recent.map((o) => (
            <li key={o.id}>
              <Link href={`/admin/orders/${o.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 hover:bg-slate-50">
                <span className="font-mono text-sm font-semibold">{o.orderNumber}</span>
                <span className="min-w-0 flex-1 truncate text-sm text-slate-600">{o.name}</span>
                <StatusBadge status={o.status} />
                <PayBadge method={o.paymentMethod} status={o.paymentStatus} />
                <span className="w-20 text-right text-sm font-semibold">{formatINR(o.total)}</span>
                <span className="w-16 text-right text-xs text-slate-400">{ago(o.createdAt, now)}</span>
              </Link>
            </li>
          ))}
          {!recent.length && <li className="px-4 py-8 text-center text-sm text-slate-500">No orders yet.</li>}
        </ul>
      </section>
    </>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="a-card p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
      <p className="text-xs text-slate-500">{sub}</p>
    </div>
  );
}

function Action({ href, n, label, hint, tone }: { href: string; n: number; label: string; hint: string; tone: "amber" | "blue" | "violet" }) {
  const cls = { amber: "border-amber-200 bg-amber-50", blue: "border-blue-200 bg-blue-50", violet: "border-violet-200 bg-violet-50" }[tone];
  return (
    <Link href={href} className={`rounded-xl border p-4 transition hover:shadow-sm ${cls}`}>
      <p className="text-3xl font-bold text-slate-900">{n}</p>
      <p className="text-sm font-semibold text-slate-800">{label}</p>
      <p className="text-xs text-slate-500">{hint}</p>
    </Link>
  );
}
