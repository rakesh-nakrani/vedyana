import Link from "next/link";
import { connection } from "next/server";
import { desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { products, reviewMedia, reviews } from "@/db/schema";
import { formatPhone } from "@/lib/india";
import { Stars } from "@/components/icon";
import { SubmitButton } from "@/components/admin/forms";
import { Empty, PageHeader, fmtDateTime } from "@/components/admin/ui";
import { moderateReview } from "../actions/content";

export const metadata = { title: "Reviews" };
const TABS = ["pending", "approved", "rejected"] as const;

export default async function ReviewsPage({ searchParams }: PageProps<"/admin/reviews">) {
  await connection();
  const sp = await searchParams;
  const tab = TABS.find((t) => t === sp.tab) ?? "pending";
  const [rows, counts, prods] = await Promise.all([
    db.select().from(reviews).where(eq(reviews.status, tab)).orderBy(desc(reviews.createdAt)).limit(100),
    db.select({ s: reviews.status, n: sql<number>`count(*)` }).from(reviews).groupBy(reviews.status),
    db.select({ id: products.id, name: products.name }).from(products),
  ]);
  const media = rows.length ? await db.select().from(reviewMedia).where(inArray(reviewMedia.reviewId, rows.map((r) => r.id))) : [];

  return (
    <>
      <PageHeader title="Reviews" subtitle="New reviews stay hidden until you approve them. Featured reviews show on the home page." />
      <nav className="mb-4 flex gap-1">
        {TABS.map((t) => (
          <Link key={t} href={`/admin/reviews?tab=${t}`} className={`rounded-full px-3 py-1.5 text-sm font-semibold capitalize ${t === tab ? "bg-slate-900 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}>
            {t} <span className="opacity-70">{Number(counts.find((c) => c.s === t)?.n ?? 0)}</span>
          </Link>
        ))}
      </nav>
      {!rows.length && <Empty>No {tab} reviews.</Empty>}
      <div className="grid gap-3 lg:grid-cols-2">
        {rows.map((r) => (
          <article key={r.id} className="a-card p-4">
            <div className="flex flex-wrap items-center gap-2">
              <Stars rating={r.rating} className="h-4 w-4" />
              <span className="font-semibold">{r.name}</span>
              {r.verifiedBuyer && <span className="rounded bg-green-50 px-1.5 text-[11px] font-semibold text-green-700">Verified buyer</span>}
              {r.isFeatured && <span className="rounded bg-amber-50 px-1.5 text-[11px] font-semibold text-amber-700">Featured</span>}
              <span className="ml-auto text-xs text-slate-400">{fmtDateTime(r.createdAt)}</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {prods.find((p) => p.id === r.productId)?.name}
              {r.phone && ` · ${formatPhone(r.phone)}`}
            </p>
            {r.title && <p className="mt-2 font-semibold">{r.title}</p>}
            <p className="mt-1 whitespace-pre-line text-sm text-slate-700">{r.body}</p>
            {media.some((m) => m.reviewId === r.id) && (
              <div className="mt-3 flex flex-wrap gap-2">
                {media
                  .filter((m) => m.reviewId === r.id)
                  .map((m) =>
                    m.kind === "video" ? (
                      <video key={m.id} src={m.url} controls preload="metadata" className="h-28 rounded-lg bg-black" />
                    ) : (
                      <a key={m.id} href={m.url} target="_blank" rel="noopener">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={m.url} alt="" className="h-28 w-28 rounded-lg object-cover" />
                      </a>
                    ),
                  )}
              </div>
            )}
            <form action={moderateReview} className="mt-3 flex flex-wrap gap-2">
              <input type="hidden" name="id" value={r.id} />
              {r.status !== "approved" && <button name="what" value="approve" className="a-btn-primary">Approve</button>}
              {r.status !== "rejected" && <button name="what" value="reject" className="a-btn-ghost">Reject</button>}
              {r.status === "approved" && <button name="what" value={r.isFeatured ? "unfeature" : "feature"} className="a-btn-ghost">{r.isFeatured ? "Unfeature" : "Feature on home"}</button>}
              <SubmitButton name="what" value="delete" className="a-btn-ghost text-red-600" confirm="Delete this review and its photos/videos?">Delete</SubmitButton>
            </form>
          </article>
        ))}
      </div>
    </>
  );
}
