"use server";

import { revalidatePath, updateTag } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { adminUsers, contactMessages, coupons, pages, reviewMedia, reviews, settings } from "@/db/schema";
import { hashPassword, requireAdmin, requireOwner, verifyPassword } from "@/lib/auth";
import { TAGS } from "@/lib/cache-tags";
import { rupeesToPaise } from "@/lib/money";
import { readSetting } from "@/lib/data";
import { deleteUpload } from "@/lib/uploads";
import type { SettingsKey, SettingsMap } from "@/lib/settings-defaults";
import type { ActionResult } from "@/components/admin/ui";

const str = (fd: FormData, k: string, max = 1000) => String(fd.get(k) ?? "").trim().slice(0, max);
const lines = (fd: FormData, k: string) => str(fd, k, 20000).split("\n").map((s) => s.trim()).filter(Boolean);
function json<T>(fd: FormData, k: string, fallback: T): T {
  try {
    return JSON.parse(String(fd.get(k) ?? "")) as T;
  } catch {
    return fallback;
  }
}

async function writeSetting<K extends SettingsKey>(key: K, value: SettingsMap[K]) {
  await db.insert(settings).values({ key, value }).onDuplicateKeyUpdate({ set: { value, updatedAt: new Date() } });
  updateTag(TAGS.settings);
  revalidatePath("/admin", "layout");
}

/* ------------------------------- settings -------------------------------- */

export async function saveStore(_: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireAdmin();
  const cur = await readSetting("store");
  const next = { ...cur };
  for (const k of Object.keys(cur) as (keyof typeof cur)[]) if (fd.has(k)) next[k] = str(fd, k, 500);
  for (const k of ["phone", "whatsapp"] as const) {
    next[k] = next[k].replace(/\D/g, "").slice(-10);
    if (next[k].length !== 10) return { error: `Enter a 10-digit ${k} number` };
  }
  await writeSetting("store", next);
  return { ok: true, message: "Store details saved" };
}

export async function saveCommerce(_: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireAdmin();
  const cur = await readSetting("commerce");
  const money = (k: string) => Math.max(0, rupeesToPaise(Number(fd.get(k)) || 0));
  const num = (k: string) => Math.max(0, Number(fd.get(k)) || 0);
  await writeSetting("commerce", {
    ...cur,
    codEnabled: fd.get("codEnabled") === "on",
    codFee: money("codFee"),
    codMaxOrder: money("codMaxOrder"),
    shippingFee: money("shippingFee"),
    freeShippingMin: money("freeShippingMin"),
    freeShippingPrepaid: fd.get("freeShippingPrepaid") === "on",
    prepaidDiscountPercent: Math.min(50, num("prepaidDiscountPercent")),
    prepaidDiscountMax: money("prepaidDiscountMax"),
    codConfirmCallAfterHours: num("codConfirmCallAfterHours") || 2,
    maxCallAttempts: num("maxCallAttempts") || 3,
    dispatchText: str(fd, "dispatchText", 120),
    deliveryText: str(fd, "deliveryText", 120),
    orderPrefix: str(fd, "orderPrefix", 6).toUpperCase().replace(/[^A-Z]/g, "") || cur.orderPrefix,
    invoicePrefix: str(fd, "invoicePrefix", 8).toUpperCase().replace(/[^A-Z0-9]/g, "") || cur.invoicePrefix,
  });
  return { ok: true, message: "Checkout settings saved" };
}

export async function saveAnalytics(_: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireAdmin();
  const ga4Id = str(fd, "ga4Id", 30);
  const metaPixelId = str(fd, "metaPixelId", 30);
  if (ga4Id && !/^G-[A-Z0-9]+$/i.test(ga4Id)) return { error: "GA4 ID looks like G-XXXXXXX" };
  if (metaPixelId && !/^\d+$/.test(metaPixelId)) return { error: "Meta Pixel ID is a number" };
  await writeSetting("analytics", { ga4Id, metaPixelId });
  return { ok: true, message: "Tracking saved" };
}

export async function saveHome(_: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireAdmin();
  const cur = await readSetting("home");
  const g = (k: string) => str(fd, k, 2000);
  await writeSetting("home", {
    ...cur,
    announcements: lines(fd, "announcements"),
    hero: { eyebrow: g("hero.eyebrow"), title: g("hero.title"), subtitle: g("hero.subtitle"), ctaLabel: g("hero.ctaLabel"), image: g("hero.image"), imageAlt: g("hero.imageAlt") },
    featuredSlug: g("featuredSlug") || cur.featuredSlug,
    trustBadges: json(fd, "trustBadges", cur.trustBadges),
    ritual: { eyebrow: g("ritual.eyebrow"), title: g("ritual.title"), text: g("ritual.text"), image: g("ritual.image") },
    why: json(fd, "why", cur.why),
    gut: { eyebrow: g("gut.eyebrow"), title: g("gut.title"), text: g("gut.text"), image: g("gut.image"), points: lines(fd, "gut.points") },
    story: { eyebrow: g("story.eyebrow"), title: g("story.title"), text: g("story.text"), quote: g("story.quote"), image: g("story.image") },
  });
  return { ok: true, message: "Home page saved" };
}

export async function saveFaq(_: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireAdmin();
  const groups: SettingsMap["faq"] = [];
  const names = fd.getAll("group").map(String);
  names.forEach((group, i) => {
    const items = json<{ q: string; a: string }[]>(fd, `items_${i}`, []).filter((x) => x.q && x.a);
    if (group.trim() && items.length) groups.push({ group: group.trim(), items });
  });
  await writeSetting("faq", groups);
  return { ok: true, message: "FAQ saved" };
}

export async function saveCertificates(_: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireAdmin();
  const list = json<SettingsMap["certificates"]>(fd, "certificates", []).filter((c) => c.title);
  await writeSetting("certificates", list);
  return { ok: true, message: "Certificates saved" };
}

/* --------------------------------- pages --------------------------------- */

export async function savePage(_: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireAdmin();
  const id = Number(fd.get("id"));
  const title = str(fd, "title", 200);
  if (!title) return { error: "Title is required" };
  await db
    .update(pages)
    .set({ title, body: String(fd.get("body") ?? "").slice(0, 200000), seoDescription: str(fd, "seoDescription", 400), isPublished: fd.get("isPublished") === "on", updatedAt: new Date() })
    .where(eq(pages.id, id));
  updateTag(TAGS.pages);
  revalidatePath("/admin/pages", "layout");
  return { ok: true, message: "Page saved" };
}

/* -------------------------------- reviews -------------------------------- */

export async function moderateReview(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  const what = String(fd.get("what"));
  if (what === "approve" || what === "reject") {
    await db.update(reviews).set({ status: what === "approve" ? "approved" : "rejected", moderatedAt: new Date() }).where(eq(reviews.id, id));
  } else if (what === "feature" || what === "unfeature") {
    await db.update(reviews).set({ isFeatured: what === "feature" }).where(eq(reviews.id, id));
  } else if (what === "delete") {
    const media = await db.select().from(reviewMedia).where(eq(reviewMedia.reviewId, id));
    for (const m of media) await deleteUpload(m.url);
    await db.delete(reviewMedia).where(eq(reviewMedia.reviewId, id));
    await db.delete(reviews).where(eq(reviews.id, id));
  }
  updateTag(TAGS.reviews);
  revalidatePath("/admin", "layout");
}

/* -------------------------------- coupons -------------------------------- */

export async function saveCoupon(_: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireAdmin();
  const id = Number(fd.get("id")) || 0;
  const code = str(fd, "code", 40).toUpperCase().replace(/\s+/g, "");
  if (!/^[A-Z0-9_-]{3,40}$/.test(code)) return { error: "Code: 3–40 letters/numbers, no spaces" };
  const type = fd.get("type") === "flat" ? "flat" : "percent";
  const raw = Number(fd.get("value")) || 0;
  if (raw <= 0 || (type === "percent" && raw > 90)) return { error: "Enter a sensible discount value" };
  const date = (k: string) => (fd.get(k) ? new Date(`${fd.get(k)}T00:00:00+05:30`) : null);
  const ends = fd.get("endsAt") ? new Date(`${fd.get("endsAt")}T23:59:59+05:30`) : null;
  const row = {
    code,
    description: str(fd, "description", 255),
    type: type as "flat" | "percent",
    value: type === "flat" ? rupeesToPaise(raw) : Math.round(raw),
    minOrder: rupeesToPaise(Number(fd.get("minOrder")) || 0),
    maxDiscount: rupeesToPaise(Number(fd.get("maxDiscount")) || 0),
    usageLimit: Math.max(0, Number(fd.get("usageLimit")) || 0),
    prepaidOnly: fd.get("prepaidOnly") === "on",
    startsAt: date("startsAt"),
    endsAt: ends,
    isActive: fd.get("isActive") === "on",
  };
  const clash = (await db.select({ id: coupons.id }).from(coupons).where(eq(coupons.code, code)))[0];
  if (clash && clash.id !== id) return { error: "That code already exists" };
  if (id) await db.update(coupons).set(row).where(eq(coupons.id, id));
  else await db.insert(coupons).values(row);
  revalidatePath("/admin/coupons");
  return { ok: true, message: id ? "Coupon saved" : "Coupon created" };
}

export async function deleteCoupon(fd: FormData) {
  await requireAdmin();
  await db.delete(coupons).where(eq(coupons.id, Number(fd.get("id"))));
  revalidatePath("/admin/coupons");
}

/* --------------------------------- inbox --------------------------------- */

export async function markMessage(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  if (fd.get("what") === "delete") await db.delete(contactMessages).where(eq(contactMessages.id, id));
  else await db.update(contactMessages).set({ isRead: fd.get("what") !== "unread" }).where(eq(contactMessages.id, id));
  revalidatePath("/admin", "layout");
}

/* --------------------------------- users --------------------------------- */

export async function changeOwnPassword(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const current = String(fd.get("current") ?? "");
  const next = String(fd.get("next") ?? "");
  if (next.length < 10) return { error: "New password must be at least 10 characters" };
  const u = (await db.select().from(adminUsers).where(eq(adminUsers.id, admin.id)))[0];
  if (!u || !(await verifyPassword(current, u.passwordHash))) return { error: "Current password is wrong" };
  await db.update(adminUsers).set({ passwordHash: await hashPassword(next) }).where(eq(adminUsers.id, admin.id));
  return { ok: true, message: "Password changed" };
}

export async function addUser(_: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireOwner();
  const name = str(fd, "name", 120);
  const email = str(fd, "email", 190).toLowerCase();
  const password = String(fd.get("password") ?? "");
  const role = fd.get("role") === "owner" ? "owner" : "staff";
  if (!name || !/^\S+@\S+\.\S+$/.test(email)) return { error: "Enter a name and a valid email" };
  if (password.length < 10) return { error: "Password must be at least 10 characters" };
  if ((await db.select({ id: adminUsers.id }).from(adminUsers).where(eq(adminUsers.email, email))).length) return { error: "That email already has an account" };
  await db.insert(adminUsers).values({ name, email, role, passwordHash: await hashPassword(password) });
  revalidatePath("/admin/users");
  return { ok: true, message: `${name} can now sign in` };
}

export async function toggleUser(fd: FormData) {
  const me = await requireOwner();
  const id = Number(fd.get("id"));
  if (id === me.id) return;
  const u = (await db.select().from(adminUsers).where(eq(adminUsers.id, id)))[0];
  if (u) await db.update(adminUsers).set({ isActive: !u.isActive }).where(eq(adminUsers.id, id));
  revalidatePath("/admin/users");
}

export async function resetUserPassword(_: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireOwner();
  const password = String(fd.get("password") ?? "");
  if (password.length < 10) return { error: "Password must be at least 10 characters" };
  await db.update(adminUsers).set({ passwordHash: await hashPassword(password) }).where(eq(adminUsers.id, Number(fd.get("id"))));
  return { ok: true, message: "Password reset" };
}

