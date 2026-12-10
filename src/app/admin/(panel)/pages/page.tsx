import Link from "next/link";
import { connection } from "next/server";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { pages } from "@/db/schema";
import { PageHeader, fmtDate } from "@/components/admin/ui";

export const metadata = { title: "Pages & policies" };

export default async function PagesList() {
  await connection();
  const rows = await db.select().from(pages).orderBy(asc(pages.kind), asc(pages.title));
  return (
    <>
      <PageHeader title="Pages & policies" subtitle="About, contact and legal pages. FAQ and certificates are under Home page & FAQ." />
      <div className="a-card divide-y divide-slate-100">
        {rows.map((p) => (
          <Link key={p.id} href={`/admin/pages/${p.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50">
            <span className="rounded bg-slate-100 px-1.5 text-[11px] font-semibold uppercase text-slate-500">{p.kind}</span>
            <span className="flex-1 font-medium">{p.title}{!p.isPublished && <span className="ml-2 text-xs text-slate-400">(hidden)</span>}</span>
            <span className="text-xs text-slate-400">Updated {fmtDate(p.updatedAt)}</span>
          </Link>
        ))}
      </div>
    </>
  );
}
