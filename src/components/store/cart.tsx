"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type CartItem = {
  variantId: number;
  quantity: number;
  // display snapshot — the server always re-checks prices at checkout
  productName: string;
  variantLabel: string;
  price: number;
  mrp: number;
  image: string;
  slug: string;
};

type CartCtx = {
  items: CartItem[];
  ready: boolean;
  count: number;
  subtotal: number;
  open: boolean;
  setOpen: (v: boolean) => void;
  add: (item: CartItem) => void;
  setQty: (variantId: number, qty: number) => void;
  remove: (variantId: number) => void;
  clear: () => void;
};

const Ctx = createContext<CartCtx | null>(null);
const KEY = "vd_cart_v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- read saved cart once after mount
      if (raw) setItems(JSON.parse(raw));
    } catch {
      /* ignore broken storage */
    }
    setReady(true);
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) setItems(e.newValue ? JSON.parse(e.newValue) : []);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const persist = useCallback((next: CartItem[]) => {
    setItems(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* private mode etc. */
    }
  }, []);

  const value = useMemo<CartCtx>(
    () => ({
      items,
      ready,
      open,
      setOpen,
      count: items.reduce((s, i) => s + i.quantity, 0),
      subtotal: items.reduce((s, i) => s + i.price * i.quantity, 0),
      add: (item) => {
        const existing = items.find((i) => i.variantId === item.variantId);
        persist(
          existing
            ? items.map((i) => (i.variantId === item.variantId ? { ...item, quantity: Math.min(20, i.quantity + item.quantity) } : i))
            : [...items, item],
        );
      },
      setQty: (variantId, qty) =>
        persist(
          qty <= 0
            ? items.filter((i) => i.variantId !== variantId)
            : items.map((i) => (i.variantId === variantId ? { ...i, quantity: Math.min(20, qty) } : i)),
        ),
      remove: (variantId) => persist(items.filter((i) => i.variantId !== variantId)),
      clear: () => persist([]),
    }),
    [items, ready, open, persist],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart must be used inside <CartProvider>");
  return c;
}
