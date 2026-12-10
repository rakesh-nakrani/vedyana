import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getOrderByNumber } from "@/lib/orders";
import { addressText } from "@/lib/orders";
import { getSetting } from "@/lib/data";
import { formatINR } from "@/lib/money";
import { formatPhone } from "@/lib/india";
import { Icon } from "@/components/icon";
import { OrderItemsTable, StatusTracker } from "@/components/order/order-parts";
import { CopyButton, PayNow, PurchaseTracker } from "@/components/order/order-client";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };

export default function OrderPage(props: PageProps<"/order/[number]">) {
  return (
    <Suspense fallback={<div className="container-x py-20"><div className="h-72 animate-pulse rounded-3xl bg-sand" /></div>}>
      <OrderView {...props} />
    </Suspense>
  );
}

async function OrderView({ params, searchParams }: PageProps<"/order/[number]">) {
  const { number } = await params;
  const sp = await searchParams;
  const token = typeof sp.t === "string" ? sp.t : "";
  const isNew = sp.new === "1";
  const order = await getOrderByNumber(number);

  if (!order || !token || order.accessToken !== token) {
    return (
      <div className="container-x max-w-md py-20 text-center">
        <h1 className="text-3xl font-semibold">Order not found</h1>
        <p className="mt-2 text-ink-soft">Open the link from your WhatsApp message, or find your order with your phone number.</p>
        <Link href="/track" className="btn-primary mt-6">Track your order</Link>
      </div>
    );
  }

  const store = await getSetting("store");
  const unpaidOnline = order.paymentMethod === "online" && order.paymentStatus !== "paid" && order.status === "pending_payment";
  const awaitingCod = order.status === "awaiting_confirmation";
  const helpText = encodeURIComponent(`Hi Vedyana, I need help with order ${order.orderNumber}`);

  return (
    <div className="container-x max-w-3xl py-8 md:py-12">
      {(order.paymentStatus === "paid" || order.paymentMethod === "cod") && isNew && (
        <PurchaseTracker
          orderNumber={order.orderNumber}
          total={order.total}
          items={order.items.map((i) => ({ id: String(i.variantId), name: i.productName, quantity: i.quantity, price: i.unitPrice }))}
        />
      )}

      <div className="text-center">
        {unpaidOnline ? (
          <>
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-turmeric-50 text-turmeric"><Icon name="clock" className="h-8 w-8" /></span>
            <h1 className="mt-4 text-3xl font-semibold">Payment pending</h1>
            <p className="mt-2 text-ink-soft">Complete the payment to confirm your order.</p>
          </>
        ) : order.status === "cancelled" ? (
          <h1 className="text-3xl font-semibold">Order {order.orderNumber}</h1>
        ) : (
          <>
            <span className="mx-auto flex h-16 w-16 animate-fade-up items-center justify-center rounded-full bg-leaf text-white"><Icon name="check" className="h-8 w-8" strokeWidth={2.4} /></span>
            <h1 className="mt-4 text-3xl font-semibold">{isNew ? `Thank you, ${order.name.split(" ")[0]}!` : `Order ${order.orderNumber}`}</h1>
            <p className="mt-2 text-ink-soft">
              {isNew ? "Your order has been placed." : "Here's the latest on your order."}
            </p>
          </>
        )}
        <p className="mt-3 inline-flex items-center gap-2 text-sm text-muted">
          Order number <strong className="text-ink">{order.orderNumber}</strong> <CopyButton text={order.orderNumber} />
        </p>
      </div>

      {unpaidOnline && (
        <div className="card mx-auto mt-6 max-w-sm p-5">
          <PayNow token={token} label={`Pay ${formatINR(order.total)}`} autoOpen={sp.pay === "1"} allowCod />
        </div>
      )}

      {awaitingCod && (
        <div className="mt-8 rounded-3xl border border-turmeric/30 bg-turmeric-50 p-5 sm:p-6">
          <h2 className="font-sans text-lg font-bold">One last step: confirm your order</h2>
          <p className="mt-1 text-[14.5px] text-ink-soft">
            We&apos;ve sent a WhatsApp message to {formatPhone(order.phone)}. Confirm your cash-on-delivery order and address so we can dispatch it right away.
          </p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <Link href={`/c/${token}`} className="btn-leaf w-full">Confirm my order</Link>
            <PayNow token={token} label="Pay online instead & save" />
          </div>
        </div>
      )}

      <div className="card mt-8 p-5 sm:p-6">
        <StatusTracker order={order} />
        {order.status === "shipped" && order.trackingUrl && (
          <a href={order.trackingUrl} target="_blank" rel="noopener" className="btn-primary mt-6 w-full">
            <Icon name="truck" className="h-5 w-5" /> Track shipment{order.courier ? ` · ${order.courier}` : ""}
          </a>
        )}
        {order.awb && <p className="mt-3 text-center text-sm text-muted">AWB: <strong className="text-ink">{order.awb}</strong></p>}
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-5">
        <div className="card p-5 sm:p-6 md:col-span-3">
          <h2 className="mb-2 font-sans text-base font-bold">Items</h2>
          <OrderItemsTable order={order} />
        </div>
        <div className="space-y-6 md:col-span-2">
          <div className="card p-5">
            <h2 className="font-sans text-base font-bold">Delivery address</h2>
            <p className="mt-2 text-[14.5px] leading-6 text-ink-soft">
              <strong className="text-ink">{order.name}</strong><br />
              {addressText(order.address)}<br />
              {formatPhone(order.phone)}
            </p>
            {awaitingCod && <Link href={`/c/${token}#address`} className="mt-2 inline-block text-sm font-semibold text-brand">Change address</Link>}
          </div>
          <div className="card p-5">
            <h2 className="font-sans text-base font-bold">Payment</h2>
            <p className="mt-2 text-[14.5px] text-ink-soft">
              {order.paymentMethod === "cod" ? "Cash on delivery" : "Paid online"}
              {order.paymentStatus === "paid" && <span className="ml-2 rounded-full bg-leaf-50 px-2 py-0.5 text-xs font-bold text-leaf-700">PAID</span>}
            </p>
            {order.invoiceNumber && (
              <Link href={`/order/${order.orderNumber}/invoice?t=${token}`} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
                Download GST invoice <Icon name="arrow" className="h-4 w-4" />
              </Link>
            )}
          </div>
        </div>
      </div>

      <div className="mt-8 flex flex-col items-center gap-3 text-center">
        <a href={`https://wa.me/91${store.whatsapp}?text=${helpText}`} target="_blank" rel="noopener" className="btn-ghost">
          <Icon name="whatsapp" filled className="h-5 w-5 text-[#25D366]" /> Need help? WhatsApp us
        </a>
        <Link href="/" className="text-sm font-semibold text-brand">Continue shopping</Link>
      </div>
    </div>
  );
}
