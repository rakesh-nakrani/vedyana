"use client";

import { useState } from "react";
import { Icon } from "@/components/icon";

type Props = {
  productId: number;
  productName: string;
  orderToken?: string;
  defaultName?: string;
  startOpen?: boolean;
};

const MAX_FILES = 5;

export function ReviewForm({ productId, productName, orderToken, defaultName = "", startOpen = false }: Props) {
  const [open, setOpen] = useState(startOpen);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [files, setFiles] = useState<File[]>([]);
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn-ghost w-full">
        <Icon name="edit" className="h-4 w-4" /> Write a review
      </button>
    );
  }

  if (state === "done") {
    return (
      <div className="rounded-2xl border border-leaf-100 bg-leaf-50 p-5 text-center">
        <Icon name="check" className="mx-auto h-8 w-8 text-leaf" />
        <p className="mt-2 font-semibold text-leaf-700">Thank you for your review!</p>
        <p className="mt-1 text-sm text-ink-soft">It will appear on the website after a quick check by our team.</p>
      </div>
    );
  }

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    if (!rating) return setError("Please choose a star rating");
    const fd = new FormData(e.currentTarget);
    fd.set("rating", String(rating));
    fd.set("productId", String(productId));
    if (orderToken) fd.set("orderToken", orderToken);
    fd.delete("media");
    files.forEach((f) => fd.append("media", f));
    setState("sending");
    try {
      const res = await fetch("/api/reviews", { method: "POST", body: fd });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
      setState("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setState("idle");
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-line bg-white p-5" noValidate>
      <div>
        <p className="label">Your rating for {productName}</p>
        <div className="flex gap-1" onMouseLeave={() => setHover(0)} role="radiogroup" aria-label="Star rating">
          {[1, 2, 3, 4, 5].map((s) => (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={rating === s}
              aria-label={`${s} star${s > 1 ? "s" : ""}`}
              onMouseEnter={() => setHover(s)}
              onClick={() => setRating(s)}
              className="p-0.5 text-turmeric"
            >
              <svg viewBox="0 0 24 24" className="h-8 w-8" aria-hidden>
                <path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9L12 3.5Z" fill={(hover || rating) >= s ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
              </svg>
            </button>
          ))}
        </div>
      </div>
      <div>
        <label className="label" htmlFor="rv-name">Your name</label>
        <input id="rv-name" name="name" required maxLength={60} defaultValue={defaultName} className="field" autoComplete="name" />
      </div>
      {!orderToken && (
        <div>
          <label className="label" htmlFor="rv-phone">Mobile number <span className="font-normal text-muted">(optional — to show “Verified buyer”)</span></label>
          <input id="rv-phone" name="phone" inputMode="numeric" maxLength={14} className="field" autoComplete="tel-national" placeholder="10-digit mobile" />
        </div>
      )}
      <div>
        <label className="label" htmlFor="rv-title">Title <span className="font-normal text-muted">(optional)</span></label>
        <input id="rv-title" name="title" maxLength={120} className="field" placeholder="e.g. Feeling much lighter" />
      </div>
      <div>
        <label className="label" htmlFor="rv-body">Your review</label>
        <textarea id="rv-body" name="body" required minLength={10} maxLength={2000} rows={4} className="field resize-y" placeholder="How did it work for you?" />
      </div>
      <div>
        <p className="label">Photos or a video <span className="font-normal text-muted">(optional, up to {MAX_FILES})</span></p>
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line bg-cream px-4 py-4 text-sm font-semibold text-ink-soft hover:border-brand/40">
          <Icon name="camera" className="h-5 w-5" /> Add photos / video
          <input
            type="file"
            name="media"
            multiple
            accept="image/*,video/mp4,video/webm,video/quicktime"
            className="sr-only"
            onChange={(e) => {
              const picked = Array.from(e.target.files ?? []);
              setFiles((prev) => [...prev, ...picked].slice(0, MAX_FILES));
              e.target.value = "";
            }}
          />
        </label>
        {files.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-2">
            {files.map((f, i) => (
              <li key={i} className="flex items-center gap-1.5 rounded-full bg-sand px-3 py-1 text-xs">
                <Icon name={f.type.startsWith("video") ? "play" : "camera"} className="h-3.5 w-3.5" />
                <span className="max-w-[120px] truncate">{f.name}</span>
                <button type="button" onClick={() => setFiles(files.filter((_, j) => j !== i))} aria-label={`Remove ${f.name}`}>
                  <Icon name="close" className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-1.5 text-xs text-muted">Images up to 10 MB each, one video up to 50 MB.</p>
      </div>
      {/* honeypot field: real people never fill this */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
      <button type="submit" disabled={state === "sending"} className="btn-primary w-full">
        {state === "sending" ? "Submitting…" : "Submit review"}
      </button>
    </form>
  );
}
