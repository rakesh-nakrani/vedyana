"use client";

import type { RazorpayCheckout } from "@/app/(store)/actions";

type RzpResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RzpResult = { status: "paid"; response: RzpResponse } | { status: "dismissed" } | { status: "failed"; error: string };

let loading: Promise<void> | null = null;

/** Loads Razorpay Checkout only when the customer actually pays (keeps pages light). */
function loadScript() {
  if ((window as unknown as { Razorpay?: unknown }).Razorpay) return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      loading = null;
      reject(new Error("Could not load the payment window. Check your internet and try again."));
    };
    document.body.appendChild(s);
  });
  return loading;
}

export function preloadRazorpay() {
  loadScript().catch(() => {});
}

export async function openRazorpay(c: RazorpayCheckout): Promise<RzpResult> {
  await loadScript();
  return new Promise<RzpResult>((resolve) => {
    let settled = false;
    const done = (r: RzpResult) => {
      if (!settled) {
        settled = true;
        resolve(r);
      }
    };
    const Rzp = (window as unknown as { Razorpay: new (o: unknown) => { open: () => void; on: (e: string, cb: (r: { error?: { description?: string } }) => void) => void } }).Razorpay;
    const rzp = new Rzp({
      key: c.key,
      order_id: c.orderId,
      amount: c.amount,
      currency: "INR",
      name: c.name,
      description: c.description,
      image: "/images/logo.png",
      prefill: c.prefill,
      notes: c.notes,
      theme: { color: "#0048a8" },
      retry: { enabled: true, max_count: 3 },
      handler: (response: RzpResponse) => done({ status: "paid", response }),
      modal: { ondismiss: () => done({ status: "dismissed" }), confirm_close: true },
    });
    rzp.on("payment.failed", (r) => {
      // Razorpay lets the customer retry inside the window; we only record the reason.
      if (r?.error?.description) console.warn("Payment failed:", r.error.description);
    });
    rzp.open();
  });
}
