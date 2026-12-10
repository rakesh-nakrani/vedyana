import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { pages } from "@/db/schema";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { PageHeader } from "@/components/admin/ui";
import { savePage } from "../../actions/content";

export const metadata = { title: "Edit page" };

export default async function EditPage({ params }: PageProps<"/admin/pages/[id]">) {
  await connection();
  const p = (await db.select().from(pages).where(eq(pages.id, Number((await params).id))).limit(1))[0];
  if (!p) notFound();
  const url = p.kind === "policy" ? `/policies/${p.slug}` : `/pages/${p.slug}`;
  return (
    <>
      <Link href="/admin/pages" className="text-sm text-slate-500">← Pages</Link>
      <PageHeader title={p.title}>
        <a href={url} target="_blank" rel="noopener" className="a-btn-ghost">View ↗</a>
      </PageHeader>
      <ActionForm action={savePage} className="a-card space-y-4 p-4">
        <input type="hidden" name="id" value={p.id} />
        <label className="block">
          <span className="a-label">Title</span>
          <input name="title" defaultValue={p.title} className="a-input" />
        </label>
        <label className="block">
          <span className="a-label">Content</span>
          <textarea name="body" defaultValue={p.body} rows={24} className="a-input font-mono text-[13px] leading-relaxed" />
          <span className="mt-1 block text-xs text-slate-500">
            Formatting: <code>## Heading</code>, <code>**bold**</code>, <code>- list item</code>, <code>[link text](https://…)</code>. Leave a blank line between paragraphs.
          </span>
        </label>
        <label className="block">
          <span className="a-label">Google description</span>
          <input name="seoDescription" defaultValue={p.seoDescription} className="a-input" />
        </label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isPublished" defaultChecked={p.isPublished} /> Published</label>
        <SubmitButton>Save page</SubmitButton>
      </ActionForm>
    </>
  );
}
