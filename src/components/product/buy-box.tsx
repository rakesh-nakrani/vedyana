"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icon";
import { formatINR } from "@/lib/money";
import { track } from "@/lib/track";
import { useCart } from "@/components/store/cart";
import { QtyStepper } from "@/components/store/cart-drawer";
import type { Variant } from "@/lib/data";

const gramsOf = (label: string) => {
  const m = label.match(/(\d+(?:\.\d+)?)\s*(kg|g)/i);
  if (!m) return 0;
  return m[2].toLowerCase() === "kg" ? Number(m[1]) * 1000 : Number(m[1]);
};

export function perHundred(v: Pick<Variant, "label" | "price">) {
  const g = gramsOf(v.label);
  return g ? formatINR(Math.round((v.price * 100) / g)) : null;
}

type Props = {
  productId: number;
  slug: string;
  name: string;
  image: string;
  variants: Variant[];
  dispatchText: string;
  deliveryText: string;
  compact?: boolean;
};

export function BuyBox({ productId, slug, name, image, variants, dispatchText, deliveryText, compact = false }: Props) {
  const router = useRouter();
  const { add, setOpen } = useCart();
  const initial = variants.find((v) => v.isDefault) ?? variants[0];
  const [variantId, setVariantId] = useState(initial?.id);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [showSticky, setShowSticky] = useState(false);
  const ctaRef = useRef<HTMLDivElement>(null);
  const v = variants.find((x) => x.id === variantId) ?? initial;

  useEffect(() => {
    if (compact || !v) return;
    track("view_item", { value: v.price, items: [{ id: String(v.id), name, quantity: 1, price: v.price }] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (compact || !ctaRef.current) return;
    const io = new IntersectionObserver(([e]) => setShowSticky(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(ctaRef.current);
    return () => io.disconnect();
  }, [compact]);

  if (!v) return <p className="text-ink-soft">Currently unavailable.</p>;
  const soldOut = v.stock <= 0;

  const addToCart = (openDrawer: boolean) => {
    add({ variantId: v.id, quantity: qty, productName: name, variantLabel: v.label, price: v.price, mrp: v.mrp, image, slug });
    track("add_to_cart", { value: v.price * qty, items: [{ id: String(v.id), name, quantity: qty, price: v.price }] });
    if (openDrawer) setOpen(true);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };
  const buyNow = () => {
    addToCart(false);
    router.push("/checkout");
  };

  return (
    <div data-product={productId}>
      <div className="flex items-baseline gap-3">
        <span className="font-display text-[34px] font-semibold leading-none text-ink">{formatINR(v.price)}</span>
        {v.mrp > v.price && (
          <>
            <span className="text-lg text-muted line-through">{formatINR(v.mrp)}</span>
            <span className="rounded-full bg-leaf-50 px-2.5 py-1 text-xs font-bold text-leaf-700">
              {Math.round(((v.mrp - v.price) / v.mrp) * 100)}% off
            </span>
          </>
        )}
      </div>
      <p className="mt-1.5 text-[13px] text-muted">
        MRP incl. of all taxes{perHundred(v) ? ` · ${perHundred(v)} per 100 g` : ""}
      </p>

      <fieldset className="mt-6">
        <legend className="mb-2.5 flex w-full items-center justify-between text-sm font-semibold">
          Choose pack size
          {variants.length > 1 && <span className="text-xs font-medium text-muted">Bigger pack, better value</span>}
        </legend>
        <div className={`grid gap-2.5 ${variants.length >= 3 ? "grid-cols-3" : "grid-cols-2"}`}>
          {variants.map((x) => {
            const selected = x.id === v.id;
            return (
              <label
                key={x.id}
                className={`relative cursor-pointer rounded-2xl border-2 bg-white px-2 pb-3 pt-4 text-center transition ${selected ? "border-brand shadow-soft ring-4 ring-brand/10" : "border-line hover:border-ink/25"} ${x.stock <= 0 ? "opacity-50" : ""}`}
              >
                <input type="radio" name="variant" className="sr-only" checked={selected} onChange={() => setVariantId(x.id)} />
                {x.badge && (
                  <span className={`absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-white ${x.badge.toLowerCase().includes("value") ? "bg-turmeric" : "bg-leaf"}`}>
                    {x.badge}
                  </span>
                )}
                <span className="block text-[17px] font-bold text-ink">{x.label}</span>
                <span className="mt-0.5 block text-[15px] font-semibold text-ink-soft">{formatINR(x.price)}</span>
                {perHundred(x) && <span className="mt-0.5 block text-[11.5px] text-muted">{perHundred(x)}/100 g</span>}
                {x.stock <= 0 && <span className="mt-1 block text-[11px] font-semibold text-red-600">Sold out</span>}
              </label>
            );
          })}
        </div>
      </fieldset>

      <div ref={ctaRef} className="mt-5 flex flex-wrap gap-2.5">
        <QtyStepper value={qty} onChange={(n) => setQty(Math.max(1, Math.min(20, n)))} />
        <button type="button" disabled={soldOut} onClick={() => addToCart(true)} className="btn-ghost min-w-[150px] flex-1 border-brand/30 text-brand">
          {added ? <><Icon name="check" className="h-4 w-4" /> Added</> : "Add to cart"}
        </button>
        <button type="button" disabled={soldOut} onClick={buyNow} className="btn-primary w-full text-base sm:w-auto sm:flex-1">
          {soldOut ? "Sold out" : "Buy now"}
        </button>
      </div>

      {!compact && (
        <ul className="mt-5 space-y-2 rounded-2xl bg-white/70 p-4 text-[13.5px] text-ink-soft ring-1 ring-line">
          <li className="flex items-center gap-2.5"><Icon name="truck" className="h-[18px] w-[18px] text-leaf" />{dispatchText} · {deliveryText}</li>
          <li className="flex items-center gap-2.5"><Icon name="upi" className="h-[18px] w-[18px] text-leaf" />Free shipping on UPI / card payments</li>
          <li className="flex items-center gap-2.5"><Icon name="cash" className="h-[18px] w-[18px] text-leaf" />Cash on delivery available</li>
        </ul>
      )}

      {!compact && (
        <div
          className={`no-print fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 px-4 pb-[max(env(safe-area-inset-bottom),12px)] pt-3 shadow-lift backdrop-blur transition-transform md:hidden ${showSticky ? "translate-y-0" : "translate-y-full"}`}
          aria-hidden={!showSticky}
        >
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] text-muted">{name} · {v.label}</p>
              <p className="text-lg font-bold">{formatINR(v.price)}</p>
            </div>
            <button type="button" disabled={soldOut} onClick={buyNow} className="btn-primary px-7" tabIndex={showSticky ? 0 : -1}>
              Buy now
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
