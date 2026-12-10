"use client";

import { useActionState } from "react";
import { trackOrder } from "../actions";

export function TrackForm() {
  const [state, action, pending] = useActionState(trackOrder, undefined);
  return (
    <form action={action} className="card mt-8 space-y-4 p-6">
      <div>
        <label className="label" htmlFor="t-phone">Mobile number</label>
        <input id="t-phone" name="phone" inputMode="numeric" maxLength={14} required className="field" placeholder="10-digit mobile number" autoComplete="tel-national" />
      </div>
      <div>
        <label className="label" htmlFor="t-order">Order number <span className="font-normal text-muted">(optional)</span></label>
        <input id="t-order" name="order" className="field uppercase" placeholder="e.g. VD1001" />
      </div>
      {state?.error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{state.error}</p>}
      <button className="btn-primary w-full" disabled={pending}>{pending ? "Searching…" : "Find my order"}</button>
    </form>
  );
}
