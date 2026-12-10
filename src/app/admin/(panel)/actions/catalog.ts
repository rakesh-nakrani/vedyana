"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, notInArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { productImages, products, variants, type FaqItem, type KeyValue, type StepItem } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { TAGS } from "@/lib/cache-tags";
import { rupeesToPaise } from "@/lib/money";
import type { ActionResult } from "@/components/admin/ui";

const lines = (v: FormDataEntryValue | null) =>
  String(v ?? "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

function json<T>(v: FormDataEntryValue | null, fallback: T): T {
  try {
    return JSON.parse(String(v ?? "")) as T;
  } catch {
    return fallback;
  }
}

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 150);

function done() {
  updateTag(TAGS.catalog);
  revalidatePath("/admin/products", "layout");
}

const ProductSchema = z.object({
  name: z.string().trim().min(2).max(200),
  slug: z.string().trim().max(160),
  subtitle: z.string().trim().max(255),
  category: z.string().trim().max(120),
  shortDescription: z.string().trim().max(2000),
  description: z.string().max(60000),
  ingredients: z.string().max(20000),
  precautions: z.string().max(5000),
  hsnCode: z.string().trim().max(20).regex(/^\d*$/, "HSN code must be digits only"),
  gstRate: z.coerce.number().min(0).max(28),
  seoTitle: z.string().trim().max(255),
  seoDescription: z.string().trim().max(400),
  sort: z.coerce.number().int().default(0),
});

export async function saveProduct(_: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireAdmin();
  const id = Number(fd.get("id"));
  const parsed = ProductSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`)[0] };
  const p = parsed.data;
  const slug = slugify(p.slug || p.name);
  const clash = await db.select({ id: products.id }).from(products).where(eq(products.slug, slug)).limit(1);
  if (clash[0] && clash[0].id !== id) return { error: "Another product already uses this URL slug." };
  await db
    .update(products)
    .set({
      ...p,
      slug,
      gstRate: p.gstRate.toFixed(2),
      highlights: lines(fd.get("highlights")),
      specs: json<KeyValue[]>(fd.get("specs"), []).filter((s) => s.label && s.value),
      howToUse: json<StepItem[]>(fd.get("howToUse"), []).filter((s) => s.title || s.text),
      faqs: json<FaqItem[]>(fd.get("faqs"), []).filter((f) => f.q && f.a),
      isActive: fd.get("isActive") === "on",
      updatedAt: new Date(),
    })
    .where(eq(products.id, id));
  done();
  return { ok: true, message: "Product saved. The store updates right away." };
}

type VariantIn = { id?: number | string; label: string; sku: string; price: string; mrp: string; stock: string; weightGrams: string; badge: string; isDefault: string; isActive: string };

export async function saveVariants(_: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireAdmin();
  const productId = Number(fd.get("id"));
  const list = json<VariantIn[]>(fd.get("variants"), []);
  if (!list.length) return { error: "Add at least one size / variant." };
  for (const v of list) {
    if (!v.label?.trim()) return { error: "Every variant needs a label (e.g. 100 g)." };
    if (!(Number(v.price) > 0)) return { error: `Enter a price for ${v.label}.` };
    if (Number(v.mrp) && Number(v.mrp) < Number(v.price)) return { error: `MRP of ${v.label} is lower than its price.` };
  }
  const defaultIdx = Math.max(0, list.findIndex((v) => v.isDefault === "yes"));
  const keep: number[] = [];
  await db.transaction(async (tx) => {
    for (const [i, v] of list.entries()) {
      const row = {
        productId,
        label: v.label.trim().slice(0, 80),
        sku: (v.sku ?? "").trim().slice(0, 80),
        price: rupeesToPaise(v.price),
        mrp: rupeesToPaise(Number(v.mrp) || v.price),
        stock: Math.max(0, Math.round(Number(v.stock) || 0)),
        weightGrams: Math.max(0, Math.round(Number(v.weightGrams) || 0)),
        badge: (v.badge ?? "").trim().slice(0, 40),
        isDefault: i === defaultIdx,
        isActive: v.isActive !== "no",
        sort: i,
      };
      if (v.id) {
        await tx.update(variants).set(row).where(and(eq(variants.id, Number(v.id)), eq(variants.productId, productId)));
        keep.push(Number(v.id));
      } else {
        const r = await tx.insert(variants).values(row).$returningId();
        keep.push(r[0].id);
      }
    }
    // removed variants are hidden, not deleted, because old orders refer to them
    await tx.update(variants).set({ isActive: false }).where(and(eq(variants.productId, productId), notInArray(variants.id, keep)));
  });
  done();
  return { ok: true, message: "Sizes, prices and stock saved." };
}

export async function saveImages(_: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireAdmin();
  const productId = Number(fd.get("id"));
  const list = json<{ url: string; alt: string }[]>(fd.get("images"), []).filter((i) => i.url?.trim());
  await db.transaction(async (tx) => {
    await tx.delete(productImages).where(eq(productImages.productId, productId));
    if (list.length)
      await tx.insert(productImages).values(list.map((i, sort) => ({ productId, url: i.url.trim().slice(0, 500), alt: (i.alt ?? "").slice(0, 255), sort })));
  });
  done();
  return { ok: true, message: "Images saved. The first image is the main one." };
}

export async function createProduct(fd: FormData) {
  await requireAdmin();
  const name = String(fd.get("name") ?? "").trim() || "New product";
  let slug = slugify(name);
  if ((await db.select({ id: products.id }).from(products).where(eq(products.slug, slug))).length) slug = `${slug}-${Date.now().toString(36)}`;
  const r = await db
    .insert(products)
    .values({ name, slug, shortDescription: "", description: "", highlights: [], ingredients: "", specs: [], howToUse: [], precautions: "", faqs: [], isActive: false })
    .$returningId();
  await db.insert(variants).values({ productId: r[0].id, label: "Default", price: 29900, mrp: 29900, stock: 0, isDefault: true });
  done();
  redirect(`/admin/products/${r[0].id}`);
}
