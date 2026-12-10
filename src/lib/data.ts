/**
 * Cached reads for the storefront.
 *
 * Everything here uses `use cache`, so pages are pre-built and served
 * instantly. When an admin saves a change, the matching tag is refreshed
 * (see src/lib/cache-tags.ts), so the new content shows right away.
 */
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { pages, productImages, products, reviewMedia, reviews, settings, variants } from "@/db/schema";
import { SETTINGS_DEFAULTS, type SettingsKey, type SettingsMap } from "./settings-defaults";
import { TAGS } from "./cache-tags";

/* ------------------------------- settings -------------------------------- */

function mergeDefaults<K extends SettingsKey>(key: K, stored: unknown): SettingsMap[K] {
  const def = SETTINGS_DEFAULTS[key];
  if (stored == null) return def;
  const value = typeof stored === "string" ? safeJson(stored) : stored;
  if (Array.isArray(def)) return (Array.isArray(value) ? value : def) as SettingsMap[K];
  if (typeof def === "object" && value && typeof value === "object") {
    const merged: Record<string, unknown> = { ...(def as object) };
    for (const [k, v] of Object.entries(value as object)) {
      const d = (def as Record<string, unknown>)[k];
      merged[k] =
        d && typeof d === "object" && !Array.isArray(d) && v && typeof v === "object" && !Array.isArray(v)
          ? { ...d, ...v }
          : v;
    }
    return merged as SettingsMap[K];
  }
  return def;
}

function safeJson(s: string) {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}

/** Reads settings straight from the database (no cache). Used by admin and checkout. */
export async function readSetting<K extends SettingsKey>(key: K): Promise<SettingsMap[K]> {
  const row = await db.select().from(settings).where(eq(settings.key, key)).limit(1);
  return mergeDefaults(key, row[0]?.value);
}

export async function getSetting<K extends SettingsKey>(key: K): Promise<SettingsMap[K]> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.settings);
  return readSetting(key);
}

/* -------------------------------- catalog -------------------------------- */

export type ProductImage = { id: number; url: string; alt: string };
export type Variant = {
  id: number;
  label: string;
  sku: string;
  price: number;
  mrp: number;
  stock: number;
  badge: string;
  isDefault: boolean;
  weightGrams: number;
};
export type Product = typeof products.$inferSelect & {
  images: ProductImage[];
  variants: Variant[];
};

async function loadProducts(where?: ReturnType<typeof eq>) {
  const rows = await db
    .select()
    .from(products)
    .where(where ? and(eq(products.isActive, true), where) : eq(products.isActive, true))
    .orderBy(asc(products.sort), asc(products.id));
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const [imgs, vars] = await Promise.all([
    db.select().from(productImages).where(inArray(productImages.productId, ids)).orderBy(asc(productImages.sort), asc(productImages.id)),
    db
      .select()
      .from(variants)
      .where(and(inArray(variants.productId, ids), eq(variants.isActive, true)))
      .orderBy(asc(variants.sort), asc(variants.id)),
  ]);
  return rows.map<Product>((p) => ({
    ...p,
    images: imgs.filter((i) => i.productId === p.id).map(({ id, url, alt }) => ({ id, url, alt })),
    variants: vars
      .filter((v) => v.productId === p.id)
      .map(({ id, label, sku, price, mrp, stock, badge, isDefault, weightGrams }) => ({
        id,
        label,
        sku,
        price,
        mrp,
        stock,
        badge,
        isDefault,
        weightGrams,
      })),
  }));
}

export async function getProducts(): Promise<Product[]> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.catalog);
  return loadProducts();
}

export async function getProduct(slug: string): Promise<Product | null> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.catalog);
  const rows = await loadProducts(eq(products.slug, slug));
  return rows[0] ?? null;
}

export async function getProductSlugs(): Promise<string[]> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.catalog);
  const rows = await db.select({ slug: products.slug }).from(products).where(eq(products.isActive, true));
  return rows.map((r) => r.slug);
}

/* -------------------------------- reviews -------------------------------- */

export type PublicReview = {
  id: number;
  productId: number;
  name: string;
  rating: number;
  title: string;
  body: string;
  verifiedBuyer: boolean;
  createdAt: string;
  media: { url: string; kind: "image" | "video" }[];
};

export type ReviewSummary = { count: number; average: number; breakdown: number[] };

async function loadReviews(productId: number | null, limit: number, featuredFirst: boolean) {
  const where =
    productId == null
      ? eq(reviews.status, "approved")
      : and(eq(reviews.status, "approved"), eq(reviews.productId, productId));
  const rows = await db
    .select()
    .from(reviews)
    .where(where)
    .orderBy(...(featuredFirst ? [desc(reviews.isFeatured)] : []), desc(reviews.createdAt))
    .limit(limit);
  const media = rows.length
    ? await db
        .select()
        .from(reviewMedia)
        .where(inArray(reviewMedia.reviewId, rows.map((r) => r.id)))
        .orderBy(asc(reviewMedia.sort))
    : [];
  return rows.map<PublicReview>((r) => ({
    id: r.id,
    productId: r.productId,
    name: r.name,
    rating: r.rating,
    title: r.title,
    body: r.body,
    verifiedBuyer: r.verifiedBuyer,
    createdAt: r.createdAt.toISOString(),
    media: media.filter((m) => m.reviewId === r.id).map((m) => ({ url: m.url, kind: m.kind })),
  }));
}

export async function getProductReviews(productId: number) {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.reviews);
  const [list, stats] = await Promise.all([
    loadReviews(productId, 60, false),
    db
      .select({ rating: reviews.rating, n: sql<number>`count(*)` })
      .from(reviews)
      .where(and(eq(reviews.status, "approved"), eq(reviews.productId, productId)))
      .groupBy(reviews.rating),
  ]);
  const breakdown = [0, 0, 0, 0, 0];
  let count = 0;
  let total = 0;
  for (const s of stats) {
    const n = Number(s.n);
    breakdown[s.rating - 1] = n;
    count += n;
    total += n * s.rating;
  }
  const summary: ReviewSummary = { count, average: count ? Math.round((total / count) * 10) / 10 : 0, breakdown };
  return { list, summary };
}

export async function getHomeReviews() {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.reviews);
  return loadReviews(null, 9, true);
}

/* --------------------------------- pages --------------------------------- */

export async function getPage(slug: string) {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.pages);
  const row = await db
    .select()
    .from(pages)
    .where(and(eq(pages.slug, slug), eq(pages.isPublished, true)))
    .limit(1);
  return row[0] ?? null;
}

export async function getPageSlugs(kind: "page" | "policy") {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.pages);
  const rows = await db
    .select({ slug: pages.slug, title: pages.title, updatedAt: pages.updatedAt })
    .from(pages)
    .where(and(eq(pages.kind, kind), eq(pages.isPublished, true)))
    .orderBy(asc(pages.title));
  return rows.map((r) => ({ ...r, updatedAt: r.updatedAt.toISOString() }));
}
