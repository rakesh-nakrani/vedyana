import Link from "next/link";
import Image from "next/image";
import { asc } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/db";
import { productImages, products, variants } from "@/db/schema";
import { formatINR } from "@/lib/money";
import { PageHeader } from "@/components/admin/ui";
import { createProduct } from "../actions/catalog";

export const metadata = { title: "Products" };

export default async function ProductsPage() {
  await connection();
  const [rows, vars, imgs] = await Promise.all([
    db.select().from(products).orderBy(asc(products.sort), asc(products.id)),
    db.select().from(variants).orderBy(asc(variants.sort)),
    db.select().from(productImages).orderBy(asc(productImages.sort)),
  ]);
  return (
    <>
      <PageHeader title="Products" subtitle="Edit prices, stock, photos and product content.">
        <form action={createProduct} className="flex gap-2">
          <input name="name" placeholder="New product name" className="a-input w-48" required />
          <button className="a-btn-primary">Add product</button>
        </form>
      </PageHeader>
      <div className="space-y-3">
        {rows.map((p) => {
          const vs = vars.filter((v) => v.productId === p.id && v.isActive);
          const img = imgs.find((i) => i.productId === p.id);
          return (
            <Link key={p.id} href={`/admin/products/${p.id}`} className="a-card flex items-center gap-4 p-3 hover:shadow-sm">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                {img && <Image src={img.url} alt="" fill sizes="64px" className="object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{p.name} {!p.isActive && <span className="ml-1 rounded bg-slate-200 px-1.5 text-[11px] text-slate-600">Hidden</span>}</p>
                <p className="mt-0.5 text-sm text-slate-500">
                  {vs.map((v) => `${v.label} ${formatINR(v.price)} (${v.stock} in stock)`).join(" · ")}
                </p>
                {!p.hsnCode && <p className="text-xs font-semibold text-amber-700">HSN code missing</p>}
              </div>
              <span className="text-sm font-semibold text-brand">Edit →</span>
            </Link>
          );
        })}
      </div>
    </>
  );
}
