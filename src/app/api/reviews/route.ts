import { and, eq, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders, products, reviewMedia, reviews } from "@/db/schema";
import { normalizePhone } from "@/lib/india";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { isImage, isVideo, saveImage, saveVideo } from "@/lib/uploads";

const MAX_FILES = 5;

const bad = (error: string, status = 400) => Response.json({ error }, { status });

export async function POST(request: Request) {
  const ip = await clientIp();
  if (!(await rateLimit(`review:${ip}`, 6, 3600))) return bad("Too many reviews from your network. Please try again later.", 429);

  let fd: FormData;
  try {
    fd = await request.formData();
  } catch {
    return bad("Upload failed — please try smaller files.");
  }
  if (String(fd.get("website") || "")) return Response.json({ ok: true }); // bot

  const productId = Number(fd.get("productId"));
  const rating = Math.round(Number(fd.get("rating")));
  const name = String(fd.get("name") || "").trim().slice(0, 60);
  const title = String(fd.get("title") || "").trim().slice(0, 120);
  const body = String(fd.get("body") || "").trim().slice(0, 2000);
  const orderToken = String(fd.get("orderToken") || "");
  let phone = normalizePhone(String(fd.get("phone") || "")) ?? "";

  if (!(rating >= 1 && rating <= 5)) return bad("Please choose a star rating");
  if (name.length < 2) return bad("Please enter your name");
  if (body.length < 10) return bad("Please write at least a few words");
  const product = (await db.select({ id: products.id }).from(products).where(eq(products.id, productId)).limit(1))[0];
  if (!product) return bad("Product not found", 404);

  const files = fd.getAll("media").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length > MAX_FILES) return bad(`Please attach at most ${MAX_FILES} files`);
  if (files.filter(isVideo).length > 1) return bad("Please attach only one video");
  if (files.some((f) => !isImage(f) && !isVideo(f))) return bad("Only photos (JPG, PNG, WebP, HEIC) and videos (MP4, MOV, WebM) are allowed");

  // Verified buyer: review link from an order, or the phone has an order with this product.
  let verified = false;
  if (orderToken) {
    const o = (await db.select({ id: orders.id, phone: orders.phone }).from(orders).where(eq(orders.accessToken, orderToken)).limit(1))[0];
    if (o) {
      phone = o.phone;
      verified = true;
    }
  } else if (phone) {
    const hit = await db
      .select({ n: sql<number>`count(*)` })
      .from(orders)
      .innerJoin(orderItems, eq(orderItems.orderId, orders.id))
      .where(and(eq(orders.phone, phone), eq(orderItems.productId, productId), ne(orders.status, "cancelled"), ne(orders.status, "pending_payment")));
    verified = Number(hit[0]?.n ?? 0) > 0;
  }

  let urls: { url: string; kind: "image" | "video" }[] = [];
  try {
    urls = await Promise.all(
      files.map(async (f) => (isVideo(f) ? { url: await saveVideo(f, "reviews"), kind: "video" as const } : { url: await saveImage(f, "reviews", 1400), kind: "image" as const })),
    );
  } catch (e) {
    return bad(e instanceof Error ? e.message : "Could not save your files");
  }

  const res = await db.insert(reviews).values({ productId, name, phone, rating, title, body, status: "pending", verifiedBuyer: verified });
  const reviewId = Number(res[0].insertId);
  if (urls.length) {
    await db.insert(reviewMedia).values(urls.map((u, i) => ({ reviewId, url: u.url, kind: u.kind, sort: i })));
  }
  return Response.json({ ok: true });
}
