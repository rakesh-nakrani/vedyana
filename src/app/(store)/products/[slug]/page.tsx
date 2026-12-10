import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getProduct, getProductReviews, getProductSlugs, getSetting } from "@/lib/data";
import { siteUrl } from "@/lib/site";
import { Markdown } from "@/lib/markdown";
import { Icon, Stars } from "@/components/icon";
import { Gallery } from "@/components/product/gallery";
import { BuyBox } from "@/components/product/buy-box";
import { ReviewsSection } from "@/components/product/reviews";
import { FaqJsonLd, FaqList } from "@/components/store/faq";

export async function generateStaticParams() {
  const slugs = await getProductSlugs();
  return (slugs.length ? slugs : ["vedyana-suprabhat-churna"]).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProduct(slug);
  if (!p) return { title: "Product not found" };
  const image = p.images[0]?.url;
  return {
    title: { absolute: p.seoTitle || `${p.name} | Vedyana` },
    description: p.seoDescription || p.shortDescription,
    alternates: { canonical: `/products/${p.slug}` },
    openGraph: { title: p.name, description: p.shortDescription, images: image ? [{ url: image }] : undefined, type: "website" },
  };
}

export default function ProductPage(props: PageProps<"/products/[slug]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductContent params={props.params} />
    </Suspense>
  );
}

function ProductSkeleton() {
  return (
    <div className="container-x grid gap-8 py-8 md:grid-cols-2 md:gap-14">
      <div className="aspect-[4/5] animate-pulse rounded-3xl bg-sand" />
      <div className="space-y-4 pt-4">
        <div className="h-4 w-32 animate-pulse rounded bg-sand" />
        <div className="h-10 w-3/4 animate-pulse rounded bg-sand" />
        <div className="h-24 animate-pulse rounded-2xl bg-sand" />
      </div>
    </div>
  );
}

async function ProductContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();
  const [{ list, summary }, commerce, store] = await Promise.all([
    getProductReviews(product.id),
    getSetting("commerce"),
    getSetting("store"),
  ]);
  const url = `${siteUrl()}/products/${product.slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.shortDescription,
    image: product.images.map((i) => `${siteUrl()}${i.url}`),
    sku: product.variants[0]?.sku,
    brand: { "@type": "Brand", name: store.name },
    offers: product.variants.map((v) => ({
      "@type": "Offer",
      name: v.label,
      sku: v.sku,
      price: (v.price / 100).toFixed(2),
      priceCurrency: "INR",
      availability: v.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url,
      itemCondition: "https://schema.org/NewCondition",
    })),
    ...(summary.count > 0 && {
      aggregateRating: { "@type": "AggregateRating", ratingValue: summary.average, reviewCount: summary.count },
    }),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav className="container-x pt-5 text-[13px] text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-brand">Home</Link>
        <span className="mx-2">/</span>
        <span className="text-ink-soft">{product.name}</span>
      </nav>

      <section className="container-x grid gap-8 pb-12 pt-4 md:grid-cols-2 md:gap-14">
        <Gallery images={product.images} name={product.name} />
        <div>
          <p className="eyebrow">{product.category}</p>
          <h1 className="mt-2 text-[34px] font-semibold leading-[1.1] sm:text-[44px]">{product.name}</h1>
          <p className="mt-2 text-[16px] text-ink-soft">{product.subtitle}</p>
          {summary.count > 0 && (
            <a href="#reviews" className="mt-3 inline-flex items-center gap-2 text-sm text-ink-soft hover:text-brand">
              <Stars rating={summary.average} />
              <span><strong className="text-ink">{summary.average.toFixed(1)}</strong> · {summary.count} review{summary.count === 1 ? "" : "s"}</span>
            </a>
          )}
          {product.highlights.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2">
              {product.highlights.map((h) => (
                <li key={h} className="flex items-center gap-1.5 rounded-full bg-leaf-50 px-3 py-1.5 text-[12.5px] font-semibold text-leaf-700">
                  <Icon name="check" className="h-3.5 w-3.5" strokeWidth={2.4} /> {h}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-6">
            <BuyBox
              productId={product.id}
              slug={product.slug}
              name={product.name}
              image={product.images[0]?.url ?? ""}
              variants={product.variants}
              dispatchText={commerce.dispatchText}
              deliveryText={commerce.deliveryText}
            />
          </div>

          <div className="mt-6 grid grid-cols-3 gap-2 text-center">
            {[
              { icon: "shield" as const, t: "FSSAI licensed", s: store.fssai ? `No. ${store.fssai.slice(0, 6)}…` : "Certified" },
              { icon: "flask" as const, t: "Pharmacy-led", s: "Quality checked" },
              { icon: "pouch" as const, t: "Zip-lock pouch", s: "Stays fresh" },
            ].map((b) => (
              <div key={b.t} className="rounded-2xl bg-white/70 px-2 py-3 ring-1 ring-line">
                <Icon name={b.icon} className="mx-auto h-6 w-6 text-leaf" />
                <p className="mt-1.5 text-[12.5px] font-bold leading-tight">{b.t}</p>
                <p className="text-[11px] text-muted">{b.s}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
            <details className="group" open>
              <summary className="flex items-center justify-between px-5 py-4 font-semibold">
                About this product <Icon name="plus" className="h-4 w-4 transition group-open:rotate-45" />
              </summary>
              <div className="px-5 pb-5"><Markdown source={product.description} /></div>
            </details>
            <details className="group">
              <summary className="flex items-center justify-between px-5 py-4 font-semibold">
                Ingredients <Icon name="plus" className="h-4 w-4 transition group-open:rotate-45" />
              </summary>
              <p className="px-5 pb-5 text-[15px] leading-7 text-ink-soft">{product.ingredients}</p>
            </details>
            <details className="group">
              <summary className="flex items-center justify-between px-5 py-4 font-semibold">
                Precautions & storage <Icon name="plus" className="h-4 w-4 transition group-open:rotate-45" />
              </summary>
              <p className="px-5 pb-5 text-[15px] leading-7 text-ink-soft">{product.precautions}</p>
            </details>
            <details className="group">
              <summary className="flex items-center justify-between px-5 py-4 font-semibold">
                Shipping & returns <Icon name="plus" className="h-4 w-4 transition group-open:rotate-45" />
              </summary>
              <div className="px-5 pb-5 text-[15px] leading-7 text-ink-soft">
                <p>{commerce.dispatchText}. {commerce.deliveryText}. Free shipping on prepaid orders; cash on delivery available.</p>
                <p className="mt-2">Being a consumable herbal product, opened packs can&apos;t be returned. Damaged or wrong items are replaced — see our <Link href="/policies/refund-policy" className="font-semibold text-brand underline">return policy</Link>.</p>
              </div>
            </details>
          </div>
        </div>
      </section>

      {/* How to use */}
      {product.howToUse.length > 0 && (
        <section className="bg-white/70 py-14">
          <div className="container-x">
            <p className="eyebrow text-center">How to use</p>
            <h2 className="mt-2 text-center text-3xl font-semibold">As easy as 1 – 2 – 3</h2>
            <ol className="mt-10 grid gap-4 md:grid-cols-3">
              {product.howToUse.map((s, i) => (
                <li key={i} className="relative rounded-3xl bg-cream p-6 ring-1 ring-line">
                  <span className="font-display text-5xl font-semibold text-turmeric/40">0{i + 1}</span>
                  <h3 className="mt-2 font-sans text-lg font-bold">{s.title}</h3>
                  <p className="mt-1 text-[15px] text-ink-soft">{s.text}</p>
                </li>
              ))}
            </ol>
            <p className="mx-auto mt-6 max-w-2xl rounded-2xl bg-turmeric-50 px-5 py-3 text-center text-[13.5px] text-ink-soft">
              <strong className="text-ink">Pregnant, nursing or on medication?</strong> Please consult a doctor or Ayurvedic practitioner before use.
            </p>
          </div>
        </section>
      )}

      {/* Specs */}
      {product.specs.length > 0 && (
        <section className="container-x py-14">
          <h2 className="text-2xl font-semibold">Product details</h2>
          <dl className="mt-5 grid overflow-hidden rounded-2xl border border-line bg-white sm:grid-cols-2">
            {product.specs.map((s) => (
              <div key={s.label} className="flex justify-between gap-4 border-b border-line px-5 py-3.5 text-[14.5px] sm:odd:border-r">
                <dt className="text-muted">{s.label}</dt>
                <dd className="text-right font-semibold text-ink">{s.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <ReviewsSection productId={product.id} productName={product.name} list={list} summary={summary} />

      {product.faqs.length > 0 && (
        <section className="container-x pb-20">
          <FaqJsonLd items={product.faqs} />
          <h2 className="mb-6 text-3xl font-semibold">Questions about {product.name}</h2>
          <FaqList items={product.faqs} />
        </section>
      )}
    </>
  );
}
