"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icon";
import { useCart } from "./cart";

export function CartButton() {
  const { count, ready, setOpen } = useCart();
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className="relative flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-white"
      aria-label={`Open cart${count ? `, ${count} items` : ""}`}
    >
      <Icon name="cart" className="h-6 w-6" />
      {ready && count > 0 && (
        <span className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-leaf px-1 text-[11px] font-bold text-white">
          {count}
        </span>
      )}
    </button>
  );
}

export function MobileMenu({ nav }: { nav: { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="-ml-2 flex h-11 w-11 items-center justify-center rounded-full hover:bg-white"
        aria-label="Open menu"
        aria-expanded={open}
      >
        <Icon name="menu" className="h-6 w-6" />
      </button>
      {open && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Menu">
          <button className="absolute inset-0 bg-ink/40" aria-label="Close menu" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[84%] max-w-sm animate-fade-up flex-col bg-cream shadow-lift">
            <div className="flex h-16 items-center justify-between border-b border-line px-5">
              <span className="font-display text-lg font-semibold">Menu</span>
              <button onClick={() => setOpen(false)} className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-white" aria-label="Close menu">
                <Icon name="close" />
              </button>
            </div>
            <nav className="flex flex-col p-3" aria-label="Mobile">
              {[{ href: "/", label: "Home" }, ...nav, { href: "/track", label: "Track your order" }].map((n) => (
                <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="flex items-center justify-between rounded-xl px-3 py-3.5 text-[16px] font-semibold text-ink hover:bg-white">
                  {n.label}
                  <Icon name="chevron" className="h-4 w-4 text-muted" />
                </Link>
              ))}
            </nav>
            <div className="mt-auto border-t border-line p-5 text-sm text-ink-soft">
              Need help? Message us on WhatsApp — we reply quickly.
            </div>
          </div>
        </div>
      )}
    </>
  );
}
