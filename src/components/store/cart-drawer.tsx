"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect } from "react";
import { Icon } from "@/components/icon";
import { formatINR } from "@/lib/money";
import { useCart } from "./cart";

export function QtyStepper({ value, onChange, small = false }: { value: number; onChange: (n: number) => void; small?: boolean }) {
  const s = small ? "h-8 w-8" : "h-11 w-11";
  return (
    <div className="inline-flex items-center rounded-full border border-ink/15 bg-white">
      <button type="button" className={`${s} flex items-center justify-center rounded-full hover:bg-sand`} onClick={() => onChange(value - 1)} aria-label="Decrease quantity">
        <Icon name="minus" className="h-4 w-4" />
      </button>
      <span className={`${small ? "w-6 text-sm" : "w-8"} text-center font-semibold tabular-nums`} aria-live="polite">{value}</span>
      <button type="button" className={`${s} flex items-center justify-center rounded-full hover:bg-sand`} onClick={() => onChange(value + 1)} aria-label="Increase quantity">
        <Icon name="plus" className="h-4 w-4" />
      </button>
    </div>
  );
}

export function CartDrawer({ freeShippingNote }: { freeShippingNote: string }) {
  const { items, open, setOpen, setQty, remove, subtotal } = useCart();
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, setOpen]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Your cart">
      <button className="absolute inset-0 bg-ink/40" aria-label="Close cart" onClick={() => setOpen(false)} />
      <div className="absolute inset-y-0 right-0 flex w-full max-w-md animate-fade-up flex-col bg-cream shadow-lift">
        <div className="flex h-16 items-center justify-between border-b border-line px-5">
          <h2 className="text-xl font-semibold">Your cart</h2>
          <button onClick={() => setOpen(false)} className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-white" aria-label="Close cart">
            <Icon name="close" />
          </button>
        </div>
        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-leaf-50 text-leaf">
              <Icon name="leaf" className="h-8 w-8" />
            </div>
            <p className="text-ink-soft">Your cart is empty.</p>
            <Link href="/products/vedyana-suprabhat-churna" onClick={() => setOpen(false)} className="btn-primary">Shop Suprabhat Churna</Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-line overflow-y-auto px-5">
              {items.map((i) => (
                <li key={i.variantId} className="flex gap-4 py-4">
                  <Image src={i.image} alt="" width={80} height={100} sizes="80px" className="h-24 w-20 rounded-xl bg-white object-cover" />
                  <div className="flex flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold leading-snug">{i.productName}</p>
                        <p className="text-sm text-muted">{i.variantLabel}</p>
                      </div>
                      <button onClick={() => remove(i.variantId)} className="p-1 text-muted hover:text-red-600" aria-label={`Remove ${i.productName}`}>
                        <Icon name="trash" className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mt-auto flex items-center justify-between pt-2">
                      <QtyStepper small value={i.quantity} onChange={(n) => setQty(i.variantId, n)} />
                      <span className="font-semibold">{formatINR(i.price * i.quantity)}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="border-t border-line bg-white p-5">
              <div className="mb-1 flex justify-between text-lg font-semibold">
                <span>Subtotal</span>
                <span>{formatINR(subtotal)}</span>
              </div>
              <p className="mb-4 text-[13px] text-leaf-700">{freeShippingNote}</p>
              <Link href="/checkout" onClick={() => setOpen(false)} className="btn-primary w-full text-base">
                Checkout <Icon name="arrow" className="h-4 w-4" />
              </Link>
              <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted">
                <Icon name="lock" className="h-3.5 w-3.5" /> Secure checkout · UPI, cards & COD
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
