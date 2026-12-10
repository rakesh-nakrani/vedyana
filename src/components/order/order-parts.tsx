import { Icon } from "@/components/icon";
import { formatINR } from "@/lib/money";
import type { FullOrder } from "@/lib/orders";

const STEPS = [
  { key: "placed", label: "Order placed", icon: "check" as const },
  { key: "confirmed", label: "Confirmed", icon: "badge" as const },
  { key: "shipped", label: "Shipped", icon: "truck" as const },
  { key: "delivered", label: "Delivered", icon: "box" as const },
];

const stepIndex = (s: FullOrder["status"]) =>
  ({ pending_payment: 0, awaiting_confirmation: 0, confirmed: 1, packed: 1, shipped: 2, delivered: 3, cancelled: -1, rto: -1 })[s];

export function StatusTracker({ order }: { order: FullOrder }) {
  const idx = stepIndex(order.status);
  if (idx < 0) {
    return (
      <div className="rounded-2xl bg-red-50 px-5 py-4 text-red-800">
        <p className="font-semibold">{order.status === "rto" ? "Returned to us by the courier" : "This order was cancelled"}</p>
        {order.cancelReason && <p className="mt-1 text-sm">{order.cancelReason}</p>}
      </div>
    );
  }
  return (
    <ol className="grid grid-cols-4 gap-1">
      {STEPS.map((s, i) => {
        const done = i <= idx;
        return (
          <li key={s.key} className="flex flex-col items-center text-center">
            <div className="flex w-full items-center">
              <span className={`h-0.5 flex-1 ${i === 0 ? "opacity-0" : done ? "bg-leaf" : "bg-line"}`} />
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${done ? "bg-leaf text-white" : "bg-sand text-muted"}`}>
                <Icon name={s.icon} className="h-5 w-5" />
              </span>
              <span className={`h-0.5 flex-1 ${i === STEPS.length - 1 ? "opacity-0" : i < idx ? "bg-leaf" : "bg-line"}`} />
            </div>
            <span className={`mt-2 text-[12px] font-semibold leading-tight ${done ? "text-ink" : "text-muted"}`}>{s.label}</span>
          </li>
        );
      })}
    </ol>
  );
}

export function OrderItemsTable({ order }: { order: FullOrder }) {
  return (
    <div>
      <ul className="divide-y divide-line">
        {order.items.map((i) => (
          <li key={i.id} className="flex justify-between gap-4 py-3 text-[14.5px]">
            <span>
              <span className="font-semibold">{i.productName}</span>
              <span className="text-muted"> · {i.variantLabel} × {i.quantity}</span>
            </span>
            <span className="font-semibold">{formatINR(i.lineTotal)}</span>
          </li>
        ))}
      </ul>
      <dl className="mt-2 space-y-1.5 border-t border-line pt-3 text-[14px]">
        <Row label="Subtotal" value={formatINR(order.subtotal)} />
        {order.discount > 0 && <Row label={`Coupon${order.couponCode ? ` (${order.couponCode})` : ""}`} value={`−${formatINR(order.discount)}`} green />}
        {order.prepaidDiscount > 0 && <Row label="Online payment discount" value={`−${formatINR(order.prepaidDiscount)}`} green />}
        <Row label="Shipping" value={order.shippingFee ? formatINR(order.shippingFee) : "FREE"} green={!order.shippingFee} />
        {order.codFee > 0 && <Row label="COD charges" value={formatINR(order.codFee)} />}
        <div className="flex justify-between border-t border-line pt-2 text-base font-bold">
          <dt>Total</dt>
          <dd>{formatINR(order.total)}</dd>
        </div>
      </dl>
    </div>
  );
}

function Row({ label, value, green = false }: { label: string; value: string; green?: boolean }) {
  return (
    <div className={`flex justify-between ${green ? "text-leaf-700" : ""}`}>
      <dt className={green ? "" : "text-ink-soft"}>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
