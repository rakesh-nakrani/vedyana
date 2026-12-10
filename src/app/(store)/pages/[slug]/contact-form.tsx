"use client";

import { useActionState } from "react";
import { sendContactMessage } from "../../actions";

export function ContactForm() {
  const [state, action, pending] = useActionState(sendContactMessage, undefined);
  if (state?.ok) return <p className="mt-4 rounded-xl bg-leaf-50 px-4 py-3 font-semibold text-leaf-700">Thank you! We&apos;ll be in touch soon.</p>;
  return (
    <form action={action} className="mt-4 space-y-3">
      <input name="name" required placeholder="Your name" className="field" autoComplete="name" />
      <input name="phone" required placeholder="Mobile number" inputMode="numeric" className="field" autoComplete="tel-national" />
      <textarea name="message" required rows={4} placeholder="How can we help?" className="field" />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button className="btn-primary w-full" disabled={pending}>{pending ? "Sending…" : "Send message"}</button>
    </form>
  );
}
