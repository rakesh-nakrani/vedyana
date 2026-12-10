import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getProducts } from "@/lib/data";
import { formatINR } from "@/lib/money";

export const metadata: Metadata = { title: "All products", description: "Shop authentic Ayurvedic herbal products from Vedyana.", alternates: { canonical: "/collections/all" } };

export default async function AllProducts() {
  const products = await getProducts();
  return (
    <div className="container-x py-10 md:py-14">
      <p className="eyebrow">Shop</p>
      <h1 className="mt-2 text-4xl font-semibold">All products</h1>
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((p) => {
          const from = Math.min(...p.variants.map((v) => v.price));
          return (
            <Link key={p.id} href={`/products/${p.slug}`} className="group card overflow-hidden">
              <div className="relative aspect-[4/5] bg-sand">
                {p.images[0] && <Image src={p.images[0].url} alt={p.images[0].alt || p.name} fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover transition duration-500 group-hover:scale-[1.03]" />}
              </div>
              <div className="p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-leaf-600">{p.category}</p>
                <h2 className="mt-1 text-xl font-semibold group-hover:text-brand">{p.name}</h2>
                <p className="mt-1 line-clamp-2 text-sm text-ink-soft">{p.subtitle}</p>
                {Number.isFinite(from) && <p className="mt-3 font-semibold">from {formatINR(from)}</p>}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
