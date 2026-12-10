"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icon";
import { useCart } from "@/components/store/cart";
import { formatINR } from "@/lib/money";
import { INDIAN_STATES } from "@/lib/india";
import { track } from "@/lib/track";
import { openRazorpay, preloadRazorpay } from "@/lib/razorpay-client";
import type { Totals } from "@/lib/pricing";
import { getQuote, payOnline, placeOrder, switchToCod, verifyPayment, type RazorpayCheckout } from "../actions";

type Method = "online" | "cod";
type Address = { name: string; line1: string; line2: string; landmark: string; city: string; state: string; pincode: string };
const EMPTY: Address = { name: "", line1: "", line2: "", landmark: "", city: "", state: "", pincode: "" };
const SAVED_KEY = "vd_checkout_v1";

type QuoteState = {
  totals: Totals;
  lines: { variantId: number; productName: string; variantLabel: string; unitPrice: number; quantity: number; stock: number }[];
  couponError: string | null;
  onlineAvailable: boolean;
} | null;

export function CheckoutForm() {
  const router = useRouter();
  const { items, ready, clear } = useCart();
  const [phone, setPhone] = useState("");
  const [addr, setAddr] = useState<Address>(EMPTY);
  const [method, setMethod] = useState<Method>("online");
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState("");
  const [note, setNote] = useState("");
  const [optIn, setOptIn] = useState(true);
  const [quote, setQuote] = useState<QuoteState>(null);
  const [error, setError] = useState<{ msg: string; field?: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState(false);
  const [unpaid, setUnpaid] = useState<{ token: string; orderNumber: string } | null>(null);
  const [showSummary, setShowSummary] = useState(false);
  const began = useRef(false);

  // restore saved details
  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(SAVED_KEY) || "null");
      if (s) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- restore saved details once
        setPhone(s.phone || "");
        setAddr({ ...EMPTY, ...s.address });
      }
    } catch {}
    preloadRazorpay();
  }, []);

  const lines = useMemo(() => items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })), [items]);

  const refreshQuote = useCallback(() => {
    if (!lines.length) return;
    startTransition(async () => {
      const q = await getQuote({ lines, method, coupon });
      if (q.ok) {
        setQuote({ totals: q.totals, lines: q.lines, couponError: q.couponError, onlineAvailable: q.onlineAvailable });
        if (!q.onlineAvailable && method === "online") setMethod("cod");
      }
    });
  }, [lines, method, coupon]);

  useEffect(() => {
    refreshQuote();
  }, [refreshQuote]);

  useEffect(() => {
    if (began.current || !quote || !items.length) return;
    began.current = true;
    track("begin_checkout", { value: quote.totals.total, items: items.map((i) => ({ id: String(i.variantId), name: i.productName, quantity: i.quantity, price: i.price })) });
  }, [quote, items]);

  const set = (k: keyof Address) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setAddr((a) => ({ ...a, [k]: e.target.value }));

  const finish = (orderNumber: string, token: string) => {
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify({ phone, address: addr }));
    } catch {}
    clear();
    router.push(`/order/${orderNumber}?t=${token}&new=1`);
  };

  const runPayment = async (rzp: RazorpayCheckout, token: string, orderNumber: string) => {
    const result = await openRazorpay(rzp);
    if (result.status === "paid") {
      const v = await verifyPayment({ token, ...result.response });
      if (v.ok) return finish(orderNumber, token);
      setError({ msg: v.error ?? "Payment verification failed" });
      setUnpaid({ token, orderNumber });
      return;
    }
    setUnpaid({ token, orderNumber });
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const source = (() => {
        try {
          return JSON.parse(sessionStorage.getItem("vd_src") || "null");
        } catch {
          return null;
        }
      })();
      const res = await placeOrder({ phone, address: addr, method, coupon, note, whatsappOptIn: optIn, lines, source });
      if (!res.ok) {
        setError({ msg: res.error, field: res.field });
        document.getElementById(res.field ? `f-${res.field.replace("address.", "")}` : "checkout-error")?.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
      if (res.method === "cod" || !res.razorpay) return finish(res.orderNumber, res.token);
      await runPayment(res.razorpay, res.token, res.orderNumber);
    } catch {
      setError({ msg: "Something went wrong. Please check your connection and try again." });
    } finally {
      setBusy(false);
    }
  };

  const retryPayment = async () => {
    if (!unpaid) return;
    setBusy(true);
    setError(null);
    const r = await payOnline(unpaid.token);
    if (!r.ok) {
      setError({ msg: r.error });
      setBusy(false);
      return;
    }
    await runPayment(r.razorpay, unpaid.token, unpaid.orderNumber);
    setBusy(false);
  };

  const chooseCod = async () => {
    if (!unpaid) return;
    setBusy(true);
    const r = await switchToCod(unpaid.token);
    setBusy(false);
    if (r.ok) return finish(unpaid.orderNumber, unpaid.token);
    setError({ msg: r.error ?? "Could not switch to cash on delivery" });
  };

  if (!ready) return <div className="container-x py-20"><div className="h-64 animate-pulse rounded-3xl bg-sand" /></div>;

  if (!items.length && !unpaid) {
    return (
      <div className="container-x flex flex-col items-center py-24 text-center">
        <Icon name="cart" className="h-10 w-10 text-muted" />
        <h1 className="mt-4 text-3xl font-semibold">Your cart is empty</h1>
        <p className="mt-2 text-ink-soft">Add something you love and come back here to check out.</p>
        <Link href="/products/vedyana-suprabhat-churna" className="btn-primary mt-6">Shop Suprabhat Churna</Link>
      </div>
    );
  }

  const t = quote?.totals;
  const fieldErr = (f: string) => (error?.field === f || error?.field === `address.${f}` ? error.msg : null);
  const inputCls = (f: string) => `field ${fieldErr(f) ? "border-red-400 ring-4 ring-red-100" : ""}`;

  const summary = (
    <div className="space-y-4">
      <ul className="divide-y divide-line">
        {items.map((i) => {
          const live = quote?.lines.find((l) => l.variantId === i.variantId);
          const price = live?.unitPrice ?? i.price;
          return (
            <li key={i.variantId} className="flex items-center gap-3 py-3">
              <div className="relative">
                <Image src={i.image} alt="" width={56} height={70} sizes="56px" className="h-[70px] w-14 rounded-xl bg-white object-cover ring-1 ring-line" />
                <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[11px] font-bold text-white">{i.quantity}</span>
              </div>
              <div className="flex-1 text-sm">
                <p className="font-semibold">{i.productName}</p>
                <p className="text-muted">{i.variantLabel}</p>
              </div>
              <span className="text-sm font-semibold">{formatINR(price * i.quantity)}</span>
            </li>
          );
        })}
      </ul>

      <div>
        <div className="flex gap-2">
          <input
            value={couponInput}
            onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
            placeholder="Coupon code"
            className="field py-2.5 uppercase"
            aria-label="Coupon code"
            id="f-coupon"
          />
          {coupon ? (
            <button type="button" className="btn-ghost px-4 py-2.5" onClick={() => { setCoupon(""); setCouponInput(""); }}>Remove</button>
          ) : (
            <button type="button" className="btn-dark px-5 py-2.5" disabled={!couponInput.trim()} onClick={() => setCoupon(couponInput.trim())}>Apply</button>
          )}
        </div>
        {coupon && quote?.couponError && <p className="mt-1.5 text-[13px] text-red-600">{quote.couponError}</p>}
        {coupon && t?.couponMessage && <p className="mt-1.5 text-[13px] text-turmeric">{t.couponMessage}</p>}
        {coupon && t?.couponCode && <p className="mt-1.5 text-[13px] font-semibold text-leaf-700">✓ {t.couponCode} applied</p>}
      </div>

      <dl className={`space-y-2 text-[14.5px] ${pending ? "opacity-60" : ""}`}>
        <div className="flex justify-between"><dt className="text-ink-soft">Subtotal</dt><dd>{t ? formatINR(t.subtotal) : "—"}</dd></div>
        {t && t.couponDiscount > 0 && <div className="flex justify-between text-leaf-700"><dt>Coupon ({t.couponCode})</dt><dd>−{formatINR(t.couponDiscount)}</dd></div>}
        {t && t.prepaidDiscount > 0 && <div className="flex justify-between text-leaf-700"><dt>Online payment discount</dt><dd>−{formatINR(t.prepaidDiscount)}</dd></div>}
        <div className="flex justify-between"><dt className="text-ink-soft">Shipping</dt><dd>{t ? (t.shippingFee ? formatINR(t.shippingFee) : <span className="font-semibold text-leaf-700">FREE</span>) : "—"}</dd></div>
        {t && t.codFee > 0 && <div className="flex justify-between"><dt className="text-ink-soft">COD charges</dt><dd>{formatINR(t.codFee)}</dd></div>}
        <div className="flex justify-between border-t border-line pt-3 text-lg font-bold"><dt>Total</dt><dd>{t ? formatINR(t.total) : "—"}</dd></div>
        <p className="text-xs text-muted">Inclusive of all taxes</p>
      </dl>
    </div>
  );

  if (unpaid) {
    return (
      <div className="container-x max-w-lg py-16">
        <div className="card p-6 text-center sm:p-8">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-turmeric-50 text-turmeric"><Icon name="clock" className="h-7 w-7" /></span>
          <h1 className="mt-4 text-2xl font-semibold">Payment not completed</h1>
          <p className="mt-2 text-ink-soft">Your order <strong>{unpaid.orderNumber}</strong> is saved. Complete the payment, or get it delivered with cash on delivery.</p>
          {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error.msg}</p>}
          <div className="mt-6 grid gap-3">
            <button className="btn-primary w-full" disabled={busy} onClick={retryPayment}>{busy ? "Please wait…" : "Try paying again"}</button>
            {quote?.totals.codAllowed !== false && (
              <button className="btn-ghost w-full" disabled={busy} onClick={chooseCod}>Pay on delivery instead</button>
            )}
          </div>
          <p className="mt-4 text-xs text-muted">If money was deducted, don&apos;t worry — it is confirmed automatically within a few minutes.</p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="container-x grid gap-8 pb-16 pt-6 lg:grid-cols-[1fr_400px] lg:gap-12" noValidate>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-semibold">Checkout</h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted"><Icon name="lock" className="h-4 w-4" /> No account needed — just your mobile number.</p>
        </div>

        {/* mobile summary toggle */}
        <div className="card overflow-hidden lg:hidden">
          <button type="button" onClick={() => setShowSummary((s) => !s)} className="flex w-full items-center justify-between px-5 py-4 text-left">
            <span className="flex items-center gap-2 font-semibold text-brand">
              <Icon name="cart" className="h-5 w-5" /> {showSummary ? "Hide" : "Show"} order summary
            </span>
            <span className="font-bold">{t ? formatINR(t.total) : ""}</span>
          </button>
          {showSummary && <div className="border-t border-line px-5 pb-5">{summary}</div>}
        </div>

        <section className="card p-5 sm:p-6">
          <h2 className="font-sans text-lg font-bold">1. Mobile number</h2>
          <p className="mt-0.5 text-[13px] text-muted">Order updates and delivery calls come on this number (WhatsApp preferred).</p>
          <div className="mt-4">
            <label className="label" htmlFor="f-phone">Mobile number</label>
            <div className={`flex items-center rounded-xl border bg-white ${fieldErr("phone") ? "border-red-400 ring-4 ring-red-100" : "border-ink/15 focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/10"}`}>
              <span className="border-r border-ink/10 px-3.5 text-[15px] font-semibold text-ink-soft">+91</span>
              <input
                id="f-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/[^\d]/g, "").slice(0, 10))}
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="10-digit mobile number"
                className="w-full rounded-r-xl bg-transparent px-3.5 py-3 text-[15px] outline-none"
                required
              />
            </div>
            {fieldErr("phone") && <p className="mt-1 text-[13px] text-red-600">{fieldErr("phone")}</p>}
          </div>
          <label className="mt-3 flex items-start gap-2.5 text-[13.5px] text-ink-soft">
            <input type="checkbox" checked={optIn} onChange={(e) => setOptIn(e.target.checked)} className="mt-0.5 h-4 w-4 accent-leaf" />
            Send me offers and wellness tips on WhatsApp (you can stop any time)
          </label>
        </section>

        <section className="card p-5 sm:p-6">
          <h2 className="font-sans text-lg font-bold">2. Delivery address</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label" htmlFor="f-name">Full name</label>
              <input id="f-name" value={addr.name} onChange={set("name")} autoComplete="name" className={inputCls("name")} required />
              {fieldErr("name") && <p className="mt-1 text-[13px] text-red-600">{fieldErr("name")}</p>}
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="f-line1">House / flat no., building, street</label>
              <input id="f-line1" value={addr.line1} onChange={set("line1")} autoComplete="address-line1" className={inputCls("line1")} required />
              {fieldErr("line1") && <p className="mt-1 text-[13px] text-red-600">{fieldErr("line1")}</p>}
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="f-line2">Area, locality <span className="font-normal text-muted">(optional)</span></label>
              <input id="f-line2" value={addr.line2} onChange={set("line2")} autoComplete="address-line2" className="field" />
            </div>
            <div>
              <label className="label" htmlFor="f-pincode">Pincode</label>
              <input id="f-pincode" value={addr.pincode} onChange={(e) => setAddr((a) => ({ ...a, pincode: e.target.value.replace(/\D/g, "").slice(0, 6) }))} inputMode="numeric" autoComplete="postal-code" className={inputCls("pincode")} required />
              {fieldErr("pincode") && <p className="mt-1 text-[13px] text-red-600">{fieldErr("pincode")}</p>}
            </div>
            <div>
              <label className="label" htmlFor="f-city">City / town</label>
              <input id="f-city" value={addr.city} onChange={set("city")} autoComplete="address-level2" className={inputCls("city")} required />
              {fieldErr("city") && <p className="mt-1 text-[13px] text-red-600">{fieldErr("city")}</p>}
            </div>
            <div>
              <label className="label" htmlFor="f-state">State</label>
              <select id="f-state" value={addr.state} onChange={set("state")} autoComplete="address-level1" className={inputCls("state")} required>
                <option value="">Select state</option>
                {INDIAN_STATES.map((s) => <option key={s.code} value={s.name}>{s.name}</option>)}
              </select>
              {fieldErr("state") && <p className="mt-1 text-[13px] text-red-600">{fieldErr("state")}</p>}
            </div>
            <div>
              <label className="label" htmlFor="f-landmark">Landmark <span className="font-normal text-muted">(optional)</span></label>
              <input id="f-landmark" value={addr.landmark} onChange={set("landmark")} className="field" />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="f-note">Delivery note <span className="font-normal text-muted">(optional)</span></label>
              <input id="f-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} className="field" placeholder="e.g. Call before delivery" />
            </div>
          </div>
        </section>

        <section className="card p-5 sm:p-6">
          <h2 className="font-sans text-lg font-bold">3. Payment</h2>
          <div className="mt-4 grid gap-3" role="radiogroup" aria-label="Payment method">
            {quote?.onlineAvailable !== false && (
              <label className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 transition ${method === "online" ? "border-brand bg-brand-50/50" : "border-line hover:border-ink/25"}`}>
                <input type="radio" name="method" checked={method === "online"} onChange={() => setMethod("online")} className="mt-1 h-4 w-4 accent-brand" />
                <span className="flex-1">
                  <span className="flex flex-wrap items-center gap-2 font-semibold">
                    Pay online <span className="text-[13px] font-normal text-muted">UPI · Cards · Net banking · Wallets</span>
                  </span>
                  <span className="mt-1 block text-[13px] font-semibold text-leaf-700">
                    {t && t.onlineSaving > 0 ? `You save ${formatINR(t.onlineSaving)} — free shipping` : "Free shipping"}
                  </span>
                </span>
                <Icon name="upi" className="h-6 w-6 text-brand" />
              </label>
            )}
            <label className={`flex items-start gap-3 rounded-2xl border-2 p-4 transition ${quote?.totals.codAllowed === false ? "cursor-not-allowed opacity-60" : "cursor-pointer"} ${method === "cod" ? "border-brand bg-brand-50/50" : "border-line hover:border-ink/25"}`}>
              <input type="radio" name="method" checked={method === "cod"} disabled={quote?.totals.codAllowed === false} onChange={() => setMethod("cod")} className="mt-1 h-4 w-4 accent-brand" />
              <span className="flex-1">
                <span className="block font-semibold">Cash on delivery</span>
                <span className="mt-1 block text-[13px] text-muted">
                  {quote?.totals.codAllowed === false ? quote.totals.codBlockedReason : "We'll confirm your order on WhatsApp before dispatch."}
                </span>
              </span>
              <Icon name="cash" className="h-6 w-6 text-ink-soft" />
            </label>
          </div>
        </section>

        <div id="checkout-error">
          {error && !error.field && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error.msg}</p>}
        </div>

        <div className="lg:hidden">
          <PlaceButton busy={busy} total={t?.total} method={method} />
        </div>
      </div>

      <aside className="hidden lg:block">
        <div className="card sticky top-24 p-6">
          <h2 className="mb-2 font-sans text-lg font-bold">Order summary</h2>
          {summary}
          <div className="mt-5">
            <PlaceButton busy={busy} total={t?.total} method={method} />
          </div>
        </div>
      </aside>
    </form>
  );
}

function PlaceButton({ busy, total, method }: { busy: boolean; total?: number; method: Method }) {
  return (
    <>
      <button type="submit" disabled={busy || total == null} className="btn-primary w-full py-4 text-base">
        {busy ? "Please wait…" : method === "online" ? `Pay ${total != null ? formatINR(total) : ""} securely` : `Place order · ${total != null ? formatINR(total) : ""}`}
      </button>
      <p className="mt-3 text-center text-xs text-muted">
        By placing the order you agree to our <Link href="/policies/terms-of-service" className="underline">terms</Link> and <Link href="/policies/refund-policy" className="underline">return policy</Link>.
      </p>
    </>
  );
}
