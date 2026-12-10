import Image from "next/image";
import { Icon, Stars } from "@/components/icon";
import type { PublicReview, ReviewSummary } from "@/lib/data";
import { ReviewForm } from "./review-form";

const dateFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });

export function ReviewCard({ r, compact = false }: { r: PublicReview; compact?: boolean }) {
  return (
    <article className="flex h-full flex-col rounded-2xl border border-line bg-white p-5">
      <div className="flex items-center justify-between gap-2">
        <Stars rating={r.rating} />
        {!compact && <time className="text-xs text-muted">{dateFmt.format(new Date(r.createdAt))}</time>}
      </div>
      {r.title && <h3 className="mt-3 font-sans text-[15.5px] font-bold">{r.title}</h3>}
      <p className={`mt-2 whitespace-pre-line text-[14.5px] leading-6 text-ink-soft ${compact ? "line-clamp-5" : ""}`}>{r.body}</p>
      {r.media.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {r.media.slice(0, compact ? 3 : 8).map((m) =>
            m.kind === "image" ? (
              <a key={m.url} href={m.url} target="_blank" rel="noopener" className="relative h-20 w-20 overflow-hidden rounded-xl bg-sand">
                <Image src={m.url} alt={`Photo from ${r.name}`} fill sizes="80px" className="object-cover" />
              </a>
            ) : (
              <video key={m.url} src={m.url} controls preload="none" playsInline className="h-32 w-24 rounded-xl bg-ink object-cover" />
            ),
          )}
        </div>
      )}
      <footer className="mt-auto flex items-center gap-2.5 pt-4">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-leaf-50 text-sm font-bold text-leaf-700">
          {r.name.trim().charAt(0).toUpperCase()}
        </span>
        <span className="text-sm font-semibold">{r.name}</span>
        {r.verifiedBuyer && (
          <span className="flex items-center gap-1 text-xs font-semibold text-leaf-700">
            <Icon name="badge" className="h-4 w-4" /> Verified buyer
          </span>
        )}
      </footer>
    </article>
  );
}

export function ReviewsSection({ productId, productName, list, summary }: { productId: number; productName: string; list: PublicReview[]; summary: ReviewSummary }) {
  return (
    <section id="reviews" className="container-x scroll-mt-24 py-16">
      <div className="grid gap-10 md:grid-cols-12">
        <div className="md:col-span-4">
          <p className="eyebrow">Reviews</p>
          <h2 className="mt-2 text-3xl font-semibold">What customers say</h2>
          {summary.count > 0 ? (
            <div className="mt-6 rounded-2xl border border-line bg-white p-5">
              <div className="flex items-center gap-3">
                <span className="font-display text-5xl font-semibold">{summary.average.toFixed(1)}</span>
                <div>
                  <Stars rating={summary.average} className="h-5 w-5" />
                  <p className="mt-1 text-sm text-muted">Based on {summary.count} review{summary.count === 1 ? "" : "s"}</p>
                </div>
              </div>
              <ul className="mt-4 space-y-1.5">
                {[5, 4, 3, 2, 1].map((s) => {
                  const n = summary.breakdown[s - 1];
                  return (
                    <li key={s} className="flex items-center gap-2 text-xs text-muted">
                      <span className="w-3 font-semibold">{s}</span>
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-sand">
                        <span className="block h-full rounded-full bg-turmeric" style={{ width: `${summary.count ? (n / summary.count) * 100 : 0}%` }} />
                      </span>
                      <span className="w-6 text-right tabular-nums">{n}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : (
            <p className="mt-4 text-ink-soft">Be the first to share your experience with {productName}.</p>
          )}
          <div className="mt-6">
            <ReviewForm productId={productId} productName={productName} />
          </div>
        </div>
        <div className="md:col-span-8">
          {list.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {list.map((r) => (
                <ReviewCard key={r.id} r={r} />
              ))}
            </div>
          ) : (
            <div className="flex h-full min-h-48 flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-white/60 p-8 text-center">
              <Icon name="star" className="h-8 w-8 text-turmeric" />
              <p className="mt-3 font-semibold">No reviews yet</p>
              <p className="mt-1 text-sm text-muted">Tried it? Your review helps others choose.</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
