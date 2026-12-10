"use client";

import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/icon";
import { useCart } from "@/components/store/cart";
import { QtyStepper } from "@/components/store/cart-drawer";
import { formatINR } from "@/lib/money";

export function CartPageView() {
  const { items, ready, setQty, remove, subtotal } = useCart();
  if (!ready) return <div className="container-x py-20"><div className="h-48 animate-pulse rounded-3xl bg-sand" /></div>;
  if (!items.length)
    return (
      <div className="container-x flex flex-col items-center py-24 text-center">
        <Icon name="cart" className="h-10 w-10 text-muted" />
        <h1 className="mt-4 text-3xl font-semibold">Your cart is empty</h1>
        <Link href="/products/vedyana-suprabhat-churna" className="btn-primary mt-6">Shop now</Link>
      </div>
    );
  return (
    <div className="container-x max-w-3xl py-10">
      <h1 className="text-3xl font-semibold">Your cart</h1>
      <ul className="card mt-6 divide-y divide-line px-5">
        {items.map((i) => (
          <li key={i.variantId} className="flex gap-4 py-5">
            <Image src={i.image} alt="" width={88} height={110} sizes="88px" className="h-28 w-22 rounded-xl object-cover" />
            <div className="flex flex-1 flex-col">
              <div className="flex justify-between gap-2">
                <div>
                  <Link href={`/products/${i.slug}`} className="font-semibold hover:text-brand">{i.productName}</Link>
                  <p className="text-sm text-muted">{i.variantLabel} · {formatINR(i.price)}</p>
                </div>
                <button onClick={() => remove(i.variantId)} className="text-muted hover:text-red-600" aria-label="Remove"><Icon name="trash" className="h-4 w-4" /></button>
              </div>
              <div className="mt-auto flex items-center justify-between">
                <QtyStepper small value={i.quantity} onChange={(n) => setQty(i.variantId, n)} />
                <span className="font-semibold">{formatINR(i.price * i.quantity)}</span>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex flex-col items-end gap-3">
        <p className="text-lg">Subtotal: <strong>{formatINR(subtotal)}</strong></p>
        <Link href="/checkout" className="btn-primary px-10">Checkout <Icon name="arrow" className="h-4 w-4" /></Link>
      </div>
    </div>
  );
}
