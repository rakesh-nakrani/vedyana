import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { productImages, products, variants } from "@/db/schema";
import { ActionForm, LinesField, ListEditor, SubmitButton } from "@/components/admin/forms";
import { PageHeader } from "@/components/admin/ui";
import { saveImages, saveProduct, saveVariants } from "../../actions/catalog";

export const metadata = { title: "Edit product" };

export default async function EditProduct({ params }: PageProps<"/admin/products/[id]">) {
  await connection();
  const id = Number((await params).id);
  const p = (await db.select().from(products).where(eq(products.id, id)).limit(1))[0];
  if (!p) notFound();
  const [vars, imgs] = await Promise.all([
    db.select().from(variants).where(eq(variants.productId, id)).orderBy(asc(variants.sort), asc(variants.id)),
    db.select().from(productImages).where(eq(productImages.productId, id)).orderBy(asc(productImages.sort)),
  ]);
  const hidden = <input type="hidden" name="id" value={id} />;
  const activeVars = vars.filter((v) => v.isActive);

  return (
    <>
      <Link href="/admin/products" className="text-sm text-slate-500">← Products</Link>
      <PageHeader title={p.name}>
        <a href={`/products/${p.slug}`} target="_blank" rel="noopener" className="a-btn-ghost">View on store ↗</a>
      </PageHeader>

      <div className="grid gap-5 xl:grid-cols-2">
        <section className="a-card p-4 xl:col-span-2">
          <h2 className="mb-1 font-bold">Sizes, prices & stock</h2>
          <p className="mb-3 text-xs text-slate-500">Prices in rupees, including GST. Set MRP higher than the price to show a strike-through discount. Mark one size as default.</p>
          <ActionForm action={saveVariants}>
            {hidden}
            <ListEditor
              name="variants"
              addLabel="Add size"
              titleKey="label"
              initial={activeVars.map((v) => ({
                id: String(v.id),
                label: v.label,
                price: String(v.price / 100),
                mrp: String(v.mrp / 100),
                stock: String(v.stock),
                weightGrams: String(v.weightGrams),
                sku: v.sku,
                badge: v.badge,
                isDefault: v.isDefault ? "yes" : "no",
                isActive: "yes",
              }))}
              fields={[
                { key: "label", label: "Label (e.g. 100 g)" },
                { key: "price", label: "Price ₹" },
                { key: "mrp", label: "MRP ₹" },
                { key: "stock", label: "Stock" },
                { key: "weightGrams", label: "Shipping weight (g)" },
                { key: "sku", label: "SKU" },
                { key: "badge", label: "Badge (e.g. Best value)" },
                { key: "isDefault", label: "Default size?", type: "select", options: ["no", "yes"] },
              ]}
            />
            <div className="mt-3"><SubmitButton>Save sizes & prices</SubmitButton></div>
          </ActionForm>
        </section>

        <section className="a-card p-4 xl:col-span-2">
          <h2 className="mb-1 font-bold">Photos</h2>
          <p className="mb-3 text-xs text-slate-500">Square photos (1:1) look best. Uploads are compressed automatically. Use the arrows to reorder; the first one is the main photo.</p>
          <ActionForm action={saveImages}>
            {hidden}
            <ListEditor name="images" addLabel="Add photo" initial={imgs.map((i) => ({ url: i.url, alt: i.alt }))} fields={[{ key: "url", label: "Image", type: "image" }, { key: "alt", label: "Description (for Google & screen readers)" }]} />
            <div className="mt-3"><SubmitButton>Save photos</SubmitButton></div>
          </ActionForm>
        </section>

        <section className="a-card p-4 xl:col-span-2">
          <h2 className="mb-3 font-bold">Details</h2>
          <ActionForm action={saveProduct} className="space-y-4">
            {hidden}
            <div className="grid gap-3 sm:grid-cols-2">
              <F name="name" label="Name" v={p.name} />
              <F name="slug" label="URL slug" v={p.slug} hint="Changing this changes the product link." />
              <F name="subtitle" label="Subtitle" v={p.subtitle} />
              <F name="category" label="Category" v={p.category} />
              <F name="hsnCode" label="HSN code (for GST invoice)" v={p.hsnCode} hint="Ask your CA. Usually 3004 (Ayurvedic medicine) or 2106 (food supplement)." />
              <F name="gstRate" label="GST rate %" v={p.gstRate} />
              <F name="sort" label="Sort order" v={String(p.sort)} />
              <label className="flex items-center gap-2 self-end pb-2 text-sm font-semibold">
                <input type="checkbox" name="isActive" defaultChecked={p.isActive} /> Visible on the store
              </label>
            </div>
            <T name="shortDescription" label="Short description (under the title)" v={p.shortDescription} rows={3} />
            <LinesField name="highlights" initial={p.highlights} label="Key benefits" hint="One per line" />
            <T name="description" label="Description (Markdown)" v={p.description} rows={8} />
            <T name="ingredients" label="Ingredients (Markdown)" v={p.ingredients} rows={5} />
            <div>
              <span className="a-label">How to use (steps)</span>
              <ListEditor name="howToUse" addLabel="Add step" initial={p.howToUse} fields={[{ key: "title", label: "Title" }, { key: "text", label: "Text", type: "textarea" }]} />
            </div>
            <div>
              <span className="a-label">Specifications</span>
              <ListEditor name="specs" addLabel="Add row" initial={p.specs} fields={[{ key: "label", label: "Label" }, { key: "value", label: "Value" }]} />
            </div>
            <T name="precautions" label="Precautions" v={p.precautions} rows={3} />
            <div>
              <span className="a-label">Product FAQs</span>
              <ListEditor name="faqs" addLabel="Add question" initial={p.faqs} titleKey="q" fields={[{ key: "q", label: "Question" }, { key: "a", label: "Answer", type: "textarea" }]} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <F name="seoTitle" label="SEO title (Google)" v={p.seoTitle} />
              <F name="seoDescription" label="SEO description" v={p.seoDescription} />
            </div>
            <SubmitButton>Save details</SubmitButton>
          </ActionForm>
        </section>
      </div>
    </>
  );
}

function F({ name, label, v, hint }: { name: string; label: string; v: string; hint?: string }) {
  return (
    <label className="block">
      <span className="a-label">{label}</span>
      <input name={name} defaultValue={v} className="a-input" />
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

function T({ name, label, v, rows }: { name: string; label: string; v: string; rows: number }) {
  return (
    <label className="block">
      <span className="a-label">{label}</span>
      <textarea name={name} defaultValue={v} rows={rows} className="a-input font-mono text-[13px]" />
    </label>
  );
}
