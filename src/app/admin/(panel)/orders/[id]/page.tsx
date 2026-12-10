import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { messageLog, orderEvents, type OrderStatus } from "@/db/schema";
import { getOrder, toWaContext } from "@/lib/orders";
import { orderLinks, eventText, waLink, whatsappProvider, type WaEvent } from "@/lib/whatsapp";
import { formatPhone, INDIAN_STATES } from "@/lib/india";
import { shiprocketConfigured } from "@/lib/shiprocket";
import { OrderItemsTable } from "@/components/order/order-parts";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { PayBadge, StatusBadge, fmtDateTime } from "@/components/admin/ui";
import { logCall, markRefunded, pushToShiprocket, resendMessage, saveAddress, saveNote, saveShipping, setStatus } from "../../actions/orders";

export const metadata = { title: "Order" };

const NEXT: Partial<Record<OrderStatus, { status: OrderStatus; label: string }[]>> = {
  awaiting_confirmation: [{ status: "confirmed", label: "✓ Confirm order" }],
  confirmed: [{ status: "packed", label: "Mark packed" }],
  packed: [{ status: "shipped", label: "Mark shipped" }],
  shipped: [
    { status: "delivered", label: "Mark delivered" },
    { status: "rto", label: "Mark RTO (returned)" },
  ],
};

const WA_EVENTS: { event: WaEvent; label: string }[] = [
  { event: "cod_confirmation", label: "COD confirmation" },
  { event: "order_confirmed", label: "Order confirmed" },
  { event: "payment_pending", label: "Payment reminder" },
  { event: "order_shipped", label: "Shipped + tracking" },
  { event: "order_delivered", label: "Delivered + review link" },
  { event: "order_cancelled", label: "Cancelled" },
];

export default async function OrderDetail({ params }: PageProps<"/admin/orders/[id]">) {
  await connection();
  const { id } = await params;
  const o = await getOrder(Number(id));
  if (!o) notFound();
  const [events, msgs] = await Promise.all([
    db.select().from(orderEvents).where(eq(orderEvents.orderId, o.id)).orderBy(desc(orderEvents.id)),
    db.select().from(messageLog).where(eq(messageLog.orderId, o.id)).orderBy(desc(messageLog.id)).limit(30),
  ]);
  const ctx = toWaContext(o);
  const links = orderLinks(o);
  const closed = o.status === "cancelled" || o.status === "rto";
  const hidden = <input type="hidden" name="orderId" value={o.id} />;

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <Link href="/admin/orders" className="text-sm text-slate-500">← Orders</Link>
        <h1 className="font-mono text-xl font-bold sm:text-2xl">{o.orderNumber}</h1>
        <StatusBadge status={o.status} />
        <PayBadge method={o.paymentMethod} status={o.paymentStatus} />
        <span className="text-sm text-slate-500">{fmtDateTime(o.createdAt)}</span>
        <span className="ml-auto flex gap-2">
          {o.invoiceNumber && <a href={links.invoice} target="_blank" rel="noopener" className="a-btn-ghost">Invoice {o.invoiceNumber}</a>}
          <a href={links.order} target="_blank" rel="noopener" className="a-btn-ghost">Customer view</a>
        </span>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-5">
          <section className="a-card p-4">
            <OrderItemsTable order={o} />
            {o.couponCode && <p className="mt-2 text-xs text-slate-500">Coupon used: <strong>{o.couponCode}</strong></p>}
            {o.customerNote && <p className="mt-2 rounded bg-amber-50 p-2 text-sm">Customer note: {o.customerNote}</p>}
            {o.razorpayPaymentId && <p className="mt-2 text-xs text-slate-500">Razorpay payment: <span className="font-mono">{o.razorpayPaymentId}</span></p>}
          </section>

          <section className="a-card p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold">Customer</h2>
                <p className="mt-1 font-semibold">{o.name}</p>
                <p className="text-sm"><a href={`tel:+91${o.phone}`} className="text-brand">{formatPhone(o.phone)}</a></p>
                <p className="mt-1 text-sm text-slate-600">{ctx.addressText}</p>
              </div>
              <Link href={`/admin/orders?q=${o.phone}`} className="text-sm font-semibold text-brand">All orders from this number</Link>
            </div>
            {!["shipped", "delivered"].includes(o.status) && !closed && (
              <details className="mt-3">
                <summary className="cursor-pointer text-sm font-semibold text-brand">Edit address</summary>
                <ActionForm action={saveAddress} className="mt-3 grid gap-2 sm:grid-cols-2">
                  {hidden}
                  <Field name="name" label="Name" v={o.address.name} />
                  <Field name="line1" label="House / street" v={o.address.line1} />
                  <Field name="line2" label="Area" v={o.address.line2} />
                  <Field name="landmark" label="Landmark" v={o.address.landmark} />
                  <Field name="city" label="City" v={o.address.city} />
                  <label>
                    <span className="a-label">State</span>
                    <select name="state" defaultValue={o.address.state} className="a-input">
                      {INDIAN_STATES.map((s) => <option key={s.name}>{s.name}</option>)}
                    </select>
                  </label>
                  <Field name="pincode" label="Pincode" v={o.address.pincode} />
                  <div className="flex items-end"><SubmitButton>Save address</SubmitButton></div>
                </ActionForm>
              </details>
            )}
          </section>

          {!["pending_payment", "awaiting_confirmation"].includes(o.status) && o.status !== "cancelled" && (
            <section className="a-card p-4">
              <h2 className="text-sm font-bold">Shipping</h2>
              {shiprocketConfigured() && ["confirmed", "packed"].includes(o.status) && (
                <ActionForm action={pushToShiprocket} className="mt-3 rounded-lg bg-slate-50 p-3">
                  {hidden}
                  <p className="text-sm text-slate-600">{o.shiprocketOrderId ? `In Shiprocket as order ${o.shiprocketOrderId}.` : "Create this order in Shiprocket."}</p>
                  <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" name="assign" defaultChecked /> Also assign the recommended courier (AWB)</label>
                  <div className="mt-2"><SubmitButton>{o.shiprocketOrderId ? "Assign courier" : "Push to Shiprocket"}</SubmitButton></div>
                </ActionForm>
              )}
              <ActionForm action={saveShipping} className="mt-3 grid gap-2 sm:grid-cols-3">
                {hidden}
                <Field name="courier" label="Courier" v={o.courier ?? ""} />
                <Field name="awb" label="AWB / tracking no." v={o.awb ?? ""} />
                <Field name="trackingUrl" label="Tracking link (optional)" v={o.trackingUrl ?? ""} />
                <div className="flex flex-wrap items-center gap-3 sm:col-span-3">
                  {["confirmed", "packed"].includes(o.status) && <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="markShipped" /> Mark as shipped and notify customer</label>}
                  <SubmitButton className="a-btn-ghost">Save tracking</SubmitButton>
                  {o.trackingUrl && <a href={o.trackingUrl} target="_blank" rel="noopener" className="text-sm font-semibold text-brand">Open tracking ↗</a>}
                </div>
              </ActionForm>
            </section>
          )}

          <section className="a-card p-4">
            <h2 className="text-sm font-bold">Timeline</h2>
            <ol className="mt-3 space-y-3 border-l-2 border-slate-100 pl-4">
              {events.map((e) => (
                <li key={e.id} className="text-sm">
                  <p>{e.message}</p>
                  <p className="text-xs text-slate-400">{fmtDateTime(e.createdAt)} · {e.actor}</p>
                </li>
              ))}
            </ol>
          </section>

          <section className="a-card p-4">
            <h2 className="text-sm font-bold">WhatsApp message log</h2>
            <p className="text-xs text-slate-500">Provider: {whatsappProvider()}</p>
            <ul className="mt-2 divide-y divide-slate-100 text-sm">
              {msgs.map((m) => (
                <li key={m.id} className="flex flex-wrap gap-x-3 py-1.5">
                  <span className="font-medium">{m.event.replace(/_/g, " ")}</span>
                  <span className={m.status === "sent" ? "text-green-700" : m.status === "failed" ? "text-red-600" : "text-slate-500"}>{m.status}</span>
                  <span className="text-xs text-slate-400">{fmtDateTime(m.createdAt)}</span>
                  {m.detail && <span className="w-full truncate text-xs text-slate-500">{m.detail}</span>}
                </li>
              ))}
              {!msgs.length && <li className="py-1.5 text-slate-500">No messages yet.</li>}
            </ul>
          </section>
        </div>

        <aside className="space-y-5">
          {!closed && (
            <section className="a-card p-4">
              <h2 className="text-sm font-bold">Next step</h2>
              <div className="mt-3 space-y-2">
                {(NEXT[o.status] ?? []).map((n) => (
                  <ActionForm key={n.status} action={setStatus}>
                    {hidden}
                    <input type="hidden" name="status" value={n.status} />
                    <SubmitButton className="a-btn-primary w-full">{n.label}</SubmitButton>
                  </ActionForm>
                ))}
                {o.status !== "delivered" && (
                  <details>
                    <summary className="cursor-pointer text-sm font-semibold text-red-600">Cancel order</summary>
                    <ActionForm action={setStatus} className="mt-2 space-y-2">
                      {hidden}
                      <input type="hidden" name="status" value="cancelled" />
                      <input name="reason" placeholder="Reason (e.g. customer declined on call)" className="a-input" />
                      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="notify" value="off" /> Don&apos;t send WhatsApp</label>
                      <SubmitButton className="a-btn-danger w-full" confirm="Cancel this order? Stock will be added back.">Cancel order</SubmitButton>
                    </ActionForm>
                  </details>
                )}
              </div>
            </section>
          )}

          {o.status === "awaiting_confirmation" && (
            <section className="a-card p-4">
              <h2 className="text-sm font-bold">Log a call</h2>
              <p className="text-xs text-slate-500">{o.callAttempts} attempt(s) so far</p>
              <ActionForm action={logCall} className="mt-2 space-y-2" resetOnSuccess>
                {hidden}
                <select name="outcome" className="a-input" defaultValue="">
                  <option value="" disabled>Outcome…</option>
                  <option>Not reachable</option>
                  <option>Busy / call back later</option>
                  <option>Switched off</option>
                  <option>Wrong number</option>
                  <option>Spoke — wants changes</option>
                </select>
                <input name="note" placeholder="Note (optional)" className="a-input" />
                <SubmitButton className="a-btn-ghost w-full">Save call</SubmitButton>
              </ActionForm>
            </section>
          )}

          <section className="a-card p-4">
            <h2 className="text-sm font-bold">WhatsApp the customer</h2>
            <p className="text-xs text-slate-500">Opens WhatsApp with the message ready to send.</p>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {WA_EVENTS.map((w) => (
                <a key={w.event} href={waLink(o.phone, eventText(w.event, ctx))} target="_blank" rel="noopener" className="rounded-lg border border-green-200 bg-green-50 px-2 py-1.5 text-center text-xs font-semibold text-green-800 hover:bg-green-100">{w.label}</a>
              ))}
            </div>
            {whatsappProvider() !== "none" && (
              <ActionForm action={resendMessage} className="mt-3 flex gap-2">
                {hidden}
                <select name="event" className="a-input text-sm">
                  {WA_EVENTS.map((w) => <option key={w.event} value={w.event}>{w.label}</option>)}
                </select>
                <SubmitButton className="a-btn-ghost shrink-0">Send auto</SubmitButton>
              </ActionForm>
            )}
          </section>

          <section className="a-card p-4">
            <h2 className="text-sm font-bold">Internal note</h2>
            <ActionForm action={saveNote} className="mt-2 space-y-2">
              {hidden}
              <textarea name="note" rows={3} defaultValue={o.internalNote ?? ""} className="a-input" placeholder="Only your team sees this" />
              <SubmitButton className="a-btn-ghost">Save note</SubmitButton>
            </ActionForm>
          </section>

          {o.paymentStatus === "paid" && closed && (
            <section className="a-card p-4">
              <h2 className="text-sm font-bold">Refund</h2>
              <p className="text-xs text-slate-500">Refund the payment from the Razorpay dashboard (or by UPI for COD), then mark it here.</p>
              <ActionForm action={markRefunded} className="mt-2 space-y-2">
                {hidden}
                <input name="ref" placeholder="Refund reference" className="a-input" />
                <SubmitButton className="a-btn-ghost">Mark refunded</SubmitButton>
              </ActionForm>
            </section>
          )}
        </aside>
      </div>
    </>
  );
}

function Field({ name, label, v }: { name: string; label: string; v: string }) {
  return (
    <label>
      <span className="a-label">{label}</span>
      <input name={name} defaultValue={v} className="a-input" />
    </label>
  );
}
