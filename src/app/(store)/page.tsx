import Image from "next/image";
import Link from "next/link";
import { getHomeReviews, getProduct, getProductReviews, getSetting } from "@/lib/data";
import { formatINR } from "@/lib/money";
import { Icon, Stars } from "@/components/icon";
import { BuyBox } from "@/components/product/buy-box";
import { ReviewCard } from "@/components/product/reviews";
import { FaqList } from "@/components/store/faq";
import { LeafMark } from "@/components/store/decor";

export default async function HomePage() {
  const [home, commerce, faq] = await Promise.all([getSetting("home"), getSetting("commerce"), getSetting("faq")]);
  const product = await getProduct(home.featuredSlug);
  const [reviews, productReviews] = await Promise.all([
    getHomeReviews(),
    product ? getProductReviews(product.id) : Promise.resolve(null),
  ]);
  const fromPrice = product?.variants.length ? Math.min(...product.variants.map((v) => v.price)) : 0;
  const summary = productReviews?.summary;
  const productHref = product ? `/products/${product.slug}` : "/collections/all";
  const topFaqs = faq.flatMap((g) => g.items).slice(0, 6);

  return (
    <>
      {/* ------------------------------ HERO ------------------------------ */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full bg-leaf-100/50 blur-3xl" />
        <div className="pointer-events-none absolute -left-32 bottom-0 h-[320px] w-[320px] rounded-full bg-turmeric-50 blur-3xl" />
        <div className="container-x relative grid items-center gap-8 pb-10 pt-7 md:grid-cols-2 md:gap-12 md:py-16">
          <div className="animate-fade-up">
            <p className="eyebrow">{home.hero.eyebrow}</p>
            <h1 className="mt-3 text-[40px] font-semibold leading-[1.05] text-ink sm:text-5xl lg:text-[64px]">
              {home.hero.title}
            </h1>
            <p className="mt-5 max-w-lg text-[16.5px] leading-7 text-ink-soft">{home.hero.subtitle}</p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href={productHref} className="btn-primary px-7 text-base">
                {home.hero.ctaLabel} <Icon name="arrow" className="h-4 w-4" />
              </Link>
              {fromPrice > 0 && (
                <span className="text-[15px] text-ink-soft">
                  from <strong className="text-ink">{formatINR(fromPrice)}</strong>
                </span>
              )}
            </div>
            {summary && summary.count > 0 && (
              <Link href={`${productHref}#reviews`} className="mt-6 inline-flex items-center gap-2 text-sm text-ink-soft">
                <Stars rating={summary.average} />
                <span><strong className="text-ink">{summary.average.toFixed(1)}</strong> · {summary.count} happy customer{summary.count === 1 ? "" : "s"}</span>
              </Link>
            )}
          </div>
          <div className="relative">
            <div className="relative mx-auto aspect-[5/4] w-full max-w-[460px] overflow-hidden rounded-[2rem] bg-white shadow-lift md:aspect-[4/5]">
              <Image
                src={home.hero.image}
                alt={home.hero.imageAlt}
                fill
                priority
                fetchPriority="high"
                sizes="(min-width: 768px) 460px, 92vw"
                className="object-cover"
              />
            </div>
            <div className="absolute -bottom-3 left-2 hidden rounded-2xl bg-white/95 px-4 py-3 shadow-lift backdrop-blur sm:block md:-left-6">
              <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                <Icon name="moon" className="h-5 w-5 text-brand" /> Take at night
              </p>
              <p className="mt-0.5 flex items-center gap-2 text-sm font-semibold text-ink">
                <Icon name="sun" className="h-5 w-5 text-turmeric" /> Feel light by morning
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* --------------------------- TRUST BADGES -------------------------- */}
      <section className="border-y border-line bg-white/70">
        <ul className="container-x grid grid-cols-2 gap-x-4 gap-y-5 py-6 md:grid-cols-4">
          {home.trustBadges.map((b) => (
            <li key={b.title} className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-leaf-50 text-leaf-600">
                <Icon name={b.icon} className="h-[22px] w-[22px]" />
              </span>
              <span>
                <span className="block text-[14.5px] font-bold leading-tight text-ink">{b.title}</span>
                <span className="block text-[12.5px] text-muted">{b.text}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* -------------------------- FEATURED PRODUCT ----------------------- */}
      {product && (
        <section className="container-x py-16 md:py-20">
          <div className="grid items-start gap-8 rounded-[2rem] bg-white p-4 shadow-soft ring-1 ring-line sm:p-6 md:grid-cols-2 md:gap-12 md:p-10">
            <Link href={productHref} className="relative block aspect-square overflow-hidden rounded-3xl bg-sand">
              <Image
                src={product.images[1]?.url ?? product.images[0]?.url ?? "/images/suprabhat-front.jpg"}
                alt={product.images[1]?.alt ?? product.name}
                fill
                sizes="(min-width: 768px) 520px, 92vw"
                className="object-cover transition duration-500 hover:scale-[1.03]"
              />
              <span className="absolute left-4 top-4 rounded-full bg-turmeric px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">Bestseller</span>
            </Link>
            <div>
              <p className="eyebrow">{product.category}</p>
              <h2 className="mt-2 text-3xl font-semibold leading-tight sm:text-4xl">
                <Link href={productHref} className="hover:text-brand">{product.name}</Link>
              </h2>
              <p className="mt-2 text-ink-soft">{product.subtitle}</p>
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
                  compact
                  productId={product.id}
                  slug={product.slug}
                  name={product.name}
                  image={product.images[0]?.url ?? ""}
                  variants={product.variants}
                  dispatchText={commerce.dispatchText}
                  deliveryText={commerce.deliveryText}
                />
              </div>
              <Link href={productHref} className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:gap-2.5">
                Ingredients, usage & full details <Icon name="arrow" className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* ------------------------------ RITUAL ----------------------------- */}
      {product && product.howToUse.length > 0 && (
        <section className="bg-ink py-16 text-white md:py-24">
          <div className="container-x grid items-center gap-10 md:grid-cols-2 md:gap-16">
            <div>
              <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-leaf-100">{home.ritual.eyebrow}</p>
              <h2 className="mt-3 text-3xl font-semibold leading-tight text-white sm:text-[42px]">{home.ritual.title}</h2>
              <p className="mt-4 max-w-md text-white/75">{home.ritual.text}</p>
              <ol className="mt-8 space-y-4">
                {product.howToUse.map((s, i) => (
                  <li key={i} className="flex gap-4 rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-turmeric font-display text-lg font-semibold text-ink">
                      {i + 1}
                    </span>
                    <span>
                      <span className="block font-semibold">{s.title}</span>
                      <span className="block text-[14.5px] text-white/70">{s.text}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem]">
              <Image src={home.ritual.image} alt="How to take Suprabhat Churna" fill sizes="(min-width: 768px) 50vw, 92vw" className="object-cover" />
            </div>
          </div>
        </section>
      )}

      {/* ---------------------------- GUT HEALTH --------------------------- */}
      <section className="container-x grid items-center gap-10 py-16 md:grid-cols-2 md:gap-16 md:py-24">
        <div className="relative aspect-[3/2] overflow-hidden rounded-[2rem] shadow-soft md:order-2">
          <Image src={home.gut.image} alt="" fill sizes="(min-width: 768px) 50vw, 92vw" className="object-cover" />
        </div>
        <div>
          <p className="eyebrow">{home.gut.eyebrow}</p>
          <h2 className="mt-3 text-3xl font-semibold leading-tight sm:text-4xl">{home.gut.title}</h2>
          <p className="mt-4 text-ink-soft">{home.gut.text}</p>
          <ul className="mt-6 space-y-3">
            {home.gut.points.map((p) => (
              <li key={p} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-leaf text-white">
                  <Icon name="check" className="h-3.5 w-3.5" strokeWidth={2.6} />
                </span>
                <span className="font-medium">{p}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------------------------- WHY VEDYANA -------------------------- */}
      <section className="bg-sand/60 py-16 md:py-24">
        <div className="container-x">
          <div className="mx-auto max-w-2xl text-center">
            <LeafMark className="mx-auto h-8 w-8 text-leaf" />
            <p className="eyebrow mt-3">Why Vedyana</p>
            <h2 className="mt-2 text-3xl font-semibold sm:text-4xl">Ayurveda, prepared with pharmacy-grade care</h2>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {home.why.map((w, i) => (
              <div key={w.title} className="rounded-3xl bg-white p-6 shadow-soft ring-1 ring-line">
                <span className="font-display text-3xl font-semibold text-leaf/40">0{i + 1}</span>
                <h3 className="mt-3 font-sans text-[17px] font-bold">{w.title}</h3>
                <p className="mt-1.5 text-[14.5px] leading-6 text-ink-soft">{w.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------ REVIEWS ---------------------------- */}
      {reviews.length > 0 && (
        <section className="container-x py-16 md:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Reviews</p>
              <h2 className="mt-2 text-3xl font-semibold sm:text-4xl">Loved by our customers</h2>
            </div>
            <Link href={`${productHref}#reviews`} className="text-sm font-semibold text-brand">Read all reviews →</Link>
          </div>
          <div className="no-scrollbar -mx-4 mt-8 flex snap-x gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:px-0">
            {reviews.slice(0, 6).map((r) => (
              <div key={r.id} className="w-[85%] shrink-0 snap-start md:w-auto">
                <ReviewCard r={r} compact />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ------------------------------- STORY ----------------------------- */}
      <section className="container-x py-16 md:py-20">
        <div className="grid items-center gap-10 overflow-hidden rounded-[2rem] bg-leaf-700 text-white md:grid-cols-2">
          <div className="relative aspect-[4/3] md:aspect-auto md:h-full md:min-h-[420px]">
            <Image src={home.story.image} alt="Herbs used in Vedyana products" fill sizes="(min-width: 768px) 50vw, 92vw" className="object-cover" />
          </div>
          <div className="p-6 pb-10 sm:p-10 md:pl-0">
            <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-leaf-100">{home.story.eyebrow}</p>
            <h2 className="mt-3 text-3xl font-semibold leading-tight text-white sm:text-4xl">{home.story.title}</h2>
            <p className="mt-4 text-white/80">{home.story.text}</p>
            {home.story.quote && <p className="mt-5 border-l-2 border-turmeric pl-4 font-display text-lg italic text-white/90">{home.story.quote}</p>}
            <Link href="/pages/about-us" className="btn mt-7 bg-white text-leaf-700 hover:bg-cream">Read our story</Link>
          </div>
        </div>
      </section>

      {/* -------------------------------- FAQ ------------------------------ */}
      {topFaqs.length > 0 && (
        <section className="container-x grid gap-10 py-16 md:grid-cols-12 md:py-20">
          <div className="md:col-span-4">
            <p className="eyebrow">FAQ</p>
            <h2 className="mt-2 text-3xl font-semibold sm:text-4xl">Questions before you buy?</h2>
            <p className="mt-3 text-ink-soft">Quick answers to what customers ask us most.</p>
            <Link href="/pages/faq" className="btn-ghost mt-6">All questions</Link>
          </div>
          <div className="md:col-span-8">
            <FaqList items={topFaqs} />
          </div>
        </section>
      )}

      {/* ------------------------------ CTA BAND --------------------------- */}
      {product && (
        <section className="container-x pb-20">
          <div className="relative overflow-hidden rounded-[2rem] bg-brand px-6 py-12 text-center text-white sm:px-12">
            <LeafMark className="absolute -left-6 -top-6 h-40 w-40 text-white/5" />
            <LeafMark className="absolute -bottom-10 -right-6 h-48 w-48 rotate-180 text-white/5" />
            <h2 className="relative text-3xl font-semibold text-white sm:text-4xl">Tonight&apos;s spoon, tomorrow&apos;s lighter morning.</h2>
            <p className="relative mx-auto mt-3 max-w-lg text-white/80">
              Free shipping on prepaid orders · Cash on delivery across India
            </p>
            <Link href={productHref} className="btn relative mt-7 bg-white px-8 text-brand hover:bg-cream">
              Shop now {fromPrice > 0 && `· from ${formatINR(fromPrice)}`}
            </Link>
          </div>
        </section>
      )}
    </>
  );
}
