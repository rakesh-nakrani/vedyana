"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icon";
import { INDIAN_STATES } from "@/lib/india";
import { cancelByCustomer, confirmCodOrder, updateAddressByCustomer } from "@/app/(store)/actions";
import type { Address } from "@/db/schema";

export function ConfirmActions({ token, address }: { token: string; address: Address }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"idle" | "edit" | "cancel">("idle");
  const [a, setA] = useState(address);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  const run = async (fn: () => Promise<{ ok: boolean; error?: string }>) => {
    setBusy(true);
    setError(null);
    const r = await fn();
    setBusy(false);
    if (!r.ok) return setError(r.error ?? "Something went wrong");
    setMode("idle");
    router.refresh();
  };
  const set = (k: keyof Address) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setA({ ...a, [k]: e.target.value });

  return (
    <div className="space-y-3" id="address">
      {mode === "idle" && (
        <>
          <button className="btn-leaf w-full py-4 text-base" disabled={busy} onClick={() => run(() => confirmCodOrder(token))}>
            <Icon name="check" className="h-5 w-5" strokeWidth={2.4} /> {busy ? "Confirming…" : "Yes, confirm my order"}
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button className="btn-ghost" onClick={() => setMode("edit")}>Change address</button>
            <button className="btn-ghost text-red-700" onClick={() => setMode("cancel")}>Cancel order</button>
          </div>
        </>
      )}
      {mode === "edit" && (
        <form
          className="space-y-3 rounded-2xl border border-line bg-white p-4"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => updateAddressByCustomer(token, a));
          }}
        >
          <input className="field" value={a.name} onChange={set("name")} placeholder="Full name" required />
          <input className="field" value={a.line1} onChange={set("line1")} placeholder="House / flat, street" required />
          <input className="field" value={a.line2} onChange={set("line2")} placeholder="Area, locality" />
          <input className="field" value={a.landmark} onChange={set("landmark")} placeholder="Landmark" />
          <div className="grid grid-cols-2 gap-2">
            <input className="field" value={a.pincode} onChange={set("pincode")} placeholder="Pincode" inputMode="numeric" maxLength={6} required />
            <input className="field" value={a.city} onChange={set("city")} placeholder="City" required />
          </div>
          <select className="field" value={a.state} onChange={set("state")} required>
            {INDIAN_STATES.map((s) => <option key={s.code}>{s.name}</option>)}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="btn-ghost" onClick={() => setMode("idle")}>Back</button>
            <button className="btn-primary" disabled={busy}>Save address</button>
          </div>
        </form>
      )}
      {mode === "cancel" && (
        <div className="space-y-3 rounded-2xl border border-red-200 bg-red-50/50 p-4">
          <p className="font-semibold">Cancel this order?</p>
          <select className="field" value={reason} onChange={(e) => setReason(e.target.value)}>
            <option value="">Choose a reason (optional)</option>
            <option>Ordered by mistake</option>
            <option>Want to change the pack size</option>
            <option>Delivery takes too long</option>
            <option>Found a better price</option>
            <option>Other</option>
          </select>
          <div className="grid grid-cols-2 gap-2">
            <button className="btn-ghost" onClick={() => setMode("idle")}>Keep order</button>
            <button className="btn bg-red-600 text-white hover:bg-red-700" disabled={busy} onClick={() => run(() => cancelByCustomer(token, reason))}>Cancel order</button>
          </div>
        </div>
      )}
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
