"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icon";
import { formatINR } from "@/lib/money";
import { track } from "@/lib/track";
import { openRazorpay } from "@/lib/razorpay-client";
import { payOnline, switchToCod, verifyPayment } from "@/app/(store)/actions";

export function PayNow({ token, label, autoOpen = false, allowCod = false }: { token: string; label: string; autoOpen?: boolean; allowCod?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const opened = useRef(false);

  const pay = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await payOnline(token);
      if (!r.ok) return setError(r.error);
      const result = await openRazorpay(r.razorpay);
      if (result.status === "paid") {
        const v = await verifyPayment({ token, ...result.response });
        if (!v.ok) setError(v.error ?? "Payment could not be verified");
        router.refresh();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Payment failed");
    } finally {
      setBusy(false);
    }
  };

  const cod = async () => {
    setBusy(true);
    const r = await switchToCod(token);
    setBusy(false);
    if (!r.ok) setError(r.error ?? "Could not switch");
    router.refresh();
  };

  useEffect(() => {
    if (autoOpen && !opened.current) {
      opened.current = true;
      pay();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoOpen]);

  return (
    <div className="space-y-2">
      <button type="button" onClick={pay} disabled={busy} className="btn-primary w-full">
        <Icon name="upi" className="h-5 w-5" /> {busy ? "Please wait…" : label}
      </button>
      {allowCod && (
        <button type="button" onClick={cod} disabled={busy} className="btn-ghost w-full">Pay on delivery instead</button>
      )}
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}

export function PurchaseTracker({ orderNumber, total, items }: { orderNumber: string; total: number; items: { id: string; name: string; quantity: number; price: number }[] }) {
  useEffect(() => {
    const key = `vd_tracked_${orderNumber}`;
    try {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, "1");
    } catch {}
    track("purchase", { value: total, orderId: orderNumber, items });
  }, [orderNumber, total, items]);
  return null;
}

export function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="inline-flex items-center gap-1 rounded-full bg-sand px-2.5 py-1 text-xs font-semibold"
      onClick={() => {
        navigator.clipboard?.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
    >
      {done ? <><Icon name="check" className="h-3.5 w-3.5" /> Copied</> : "Copy"}
    </button>
  );
}

export const money = formatINR;
