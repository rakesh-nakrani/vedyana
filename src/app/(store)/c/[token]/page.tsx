import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { addressText, getOrderByToken } from "@/lib/orders";
import { formatINR } from "@/lib/money";
import { formatPhone } from "@/lib/india";
import { Icon } from "@/components/icon";
import { OrderItemsTable } from "@/components/order/order-parts";
import { PayNow } from "@/components/order/order-client";
import { ConfirmActions } from "./confirm-client";

export const metadata: Metadata = { title: "Confirm your order", robots: { index: false } };

export default function ConfirmPage(props: PageProps<"/c/[token]">) {
  return (
    <Suspense fallback={<div className="container-x py-20"><div className="h-72 animate-pulse rounded-3xl bg-sand" /></div>}>
      <ConfirmView {...props} />
    </Suspense>
  );
}

async function ConfirmView({ params }: PageProps<"/c/[token]">) {
  const { token } = await params;
  const order = await getOrderByToken(token);
  if (!order) {
    return (
      <div className="container-x max-w-md py-20 text-center">
        <h1 className="text-3xl font-semibold">Link expired or invalid</h1>
        <Link href="/track" className="btn-primary mt-6">Find my order</Link>
      </div>
    );
  }
  const orderLink = `/order/${order.orderNumber}?t=${order.accessToken}`;

  if (order.status !== "awaiting_confirmation") {
    const msg =
      order.status === "cancelled"
        ? "This order has been cancelled."
        : order.status === "pending_payment"
          ? "This order is waiting for online payment."
          : "Your order is confirmed. We'll WhatsApp you the tracking link as soon as it ships.";
    return (
      <div className="container-x max-w-md py-16 text-center">
        <span className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${order.status === "cancelled" ? "bg-red-50 text-red-600" : "bg-leaf text-white"}`}>
          <Icon name={order.status === "cancelled" ? "close" : "check"} className="h-8 w-8" strokeWidth={2.4} />
        </span>
        <h1 className="mt-4 text-3xl font-semibold">Order {order.orderNumber}</h1>
        <p className="mt-2 text-ink-soft">{msg}</p>
        <Link href={orderLink} className="btn-primary mt-6">View order</Link>
      </div>
    );
  }

  return (
    <div className="container-x max-w-lg py-8 md:py-12">
      <p className="eyebrow text-center">Cash on delivery</p>
      <h1 className="mt-2 text-center text-3xl font-semibold">Confirm your order</h1>
      <p className="mt-2 text-center text-ink-soft">Order <strong className="text-ink">{order.orderNumber}</strong> · {formatINR(order.total)} to pay on delivery</p>

      <div className="card mt-6 p-5">
        <OrderItemsTable order={order} />
      </div>
      <div className="card mt-4 p-5">
        <h2 className="font-sans text-sm font-bold uppercase tracking-wider text-muted">Deliver to</h2>
        <p className="mt-2 text-[15px] leading-6">
          <strong>{order.name}</strong><br />
          {addressText(order.address)}<br />
          {formatPhone(order.phone)}
        </p>
      </div>

      <div className="mt-6">
        <ConfirmActions token={token} address={order.address} />
      </div>

      <div className="mt-8 rounded-2xl bg-brand-50 p-5 text-center">
        <p className="font-semibold">Prefer to pay now?</p>
        <p className="mt-1 text-sm text-ink-soft">Pay with UPI or card and get free shipping — no cash needed at the door.</p>
        <div className="mt-3"><PayNow token={token} label="Pay online now" /></div>
      </div>
    </div>
  );
}
