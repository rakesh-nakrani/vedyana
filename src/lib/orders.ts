import "server-only";
import crypto from "node:crypto";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  coupons,
  customers,
  orderEvents,
  orderItems,
  orders,
  products,
  variants,
  type Address,
  type OrderStatus,
} from "@/db/schema";
import { readSetting } from "./data";
import { computeTotals, type CouponRule, type PaymentMethod, type PricedLine } from "./pricing";
import { financialYear } from "./india";
import { notifyCustomer, type WaEvent, type WaOrderContext } from "./whatsapp";

export type CartInputLine = { variantId: number; quantity: number };

export type PricedCartLine = PricedLine & {
  productId: number;
  productName: string;
  productSlug: string;
  variantLabel: string;
  sku: string;
  hsnCode: string;
  gstRate: string;
  weightGrams: number;
  stock: number;
};

/** Loads live prices from the database. Unknown/inactive variants are dropped. */
export async function priceCart(lines: CartInputLine[]): Promise<PricedCartLine[]> {
  const clean = lines
    .map((l) => ({ variantId: Math.trunc(Number(l.variantId)), quantity: Math.min(20, Math.max(1, Math.trunc(Number(l.quantity) || 1))) }))
    .filter((l) => Number.isFinite(l.variantId) && l.variantId > 0);
  if (!clean.length) return [];
  const rows = await db
    .select({ v: variants, p: products })
    .from(variants)
    .innerJoin(products, eq(products.id, variants.productId))
    .where(and(inArray(variants.id, clean.map((l) => l.variantId)), eq(variants.isActive, true), eq(products.isActive, true)));
  const out: PricedCartLine[] = [];
  for (const l of clean) {
    const r = rows.find((x) => x.v.id === l.variantId);
    if (!r) continue;
    const existing = out.find((o) => o.variantId === l.variantId);
    if (existing) {
      existing.quantity = Math.min(20, existing.quantity + l.quantity);
      continue;
    }
    out.push({
      variantId: r.v.id,
      unitPrice: r.v.price,
      mrp: r.v.mrp,
      quantity: l.quantity,
      productId: r.p.id,
      productName: r.p.name,
      productSlug: r.p.slug,
      variantLabel: r.v.label,
      sku: r.v.sku,
      hsnCode: r.p.hsnCode,
      gstRate: r.p.gstRate,
      weightGrams: r.v.weightGrams,
      stock: r.v.stock,
    });
  }
  return out;
}

/** Returns the coupon rule if the code exists and is currently usable. */
export async function findCoupon(code: string): Promise<{ rule: CouponRule | null; error: string | null }> {
  const c = String(code || "").trim().toUpperCase();
  if (!c) return { rule: null, error: null };
  const row = (await db.select().from(coupons).where(eq(coupons.code, c)).limit(1))[0];
  const now = new Date();
  if (!row || !row.isActive) return { rule: null, error: "This coupon code is not valid" };
  if (row.startsAt && row.startsAt > now) return { rule: null, error: "This coupon is not active yet" };
  if (row.endsAt && row.endsAt < now) return { rule: null, error: "This coupon has expired" };
  if (row.usageLimit > 0 && row.usedCount >= row.usageLimit) return { rule: null, error: "This coupon has been fully used" };
  return {
    rule: {
      code: row.code,
      type: row.type,
      value: row.value,
      minOrder: row.minOrder,
      maxDiscount: row.maxDiscount,
      prepaidOnly: row.prepaidOnly,
    },
    error: null,
  };
}

export async function quote(lines: CartInputLine[], method: PaymentMethod, couponCode: string) {
  const [priced, commerce, coupon] = await Promise.all([priceCart(lines), readSetting("commerce"), findCoupon(couponCode)]);
  const totals = computeTotals(priced, commerce, coupon.rule, method);
  return { priced, totals, coupon, commerce };
}

export const newToken = () => crypto.randomBytes(18).toString("base64url");

export function addressText(a: Address) {
  return [a.line1, a.line2, a.landmark, `${a.city}, ${a.state} - ${a.pincode}`].filter((x) => x && x.trim()).join(", ");
}

export async function addEvent(orderId: number, type: string, message: string, actor = "system") {
  await db.insert(orderEvents).values({ orderId, type, message: message.slice(0, 1000), actor });
}

export type CreateOrderInput = {
  phone: string;
  address: Address;
  method: PaymentMethod;
  lines: PricedCartLine[];
  totals: ReturnType<typeof computeTotals>;
  customerNote: string;
  whatsappOptIn: boolean;
  source: Record<string, string> | null;
};

/** Creates the order, its items, updates customer, stock and coupon usage atomically. */
export async function createOrder(input: CreateOrderInput) {
  const commerce = await readSetting("commerce");
  const token = newToken();
  const status: OrderStatus = input.method === "cod" ? "awaiting_confirmation" : "pending_payment";

  const orderId = await db.transaction(async (tx) => {
    // customer (phone is the identity)
    await tx
      .insert(customers)
      .values({
        phone: input.phone,
        name: input.address.name,
        lastAddress: input.address,
        whatsappOptIn: input.whatsappOptIn,
        ordersCount: 1,
      })
      .onDuplicateKeyUpdate({
        set: {
          name: input.address.name,
          lastAddress: input.address,
          whatsappOptIn: input.whatsappOptIn,
          ordersCount: sql`${customers.ordersCount} + 1`,
          updatedAt: new Date(),
        },
      });
    const customer = (await tx.select({ id: customers.id }).from(customers).where(eq(customers.phone, input.phone)).limit(1))[0];

    const t = input.totals;
    const res = await tx.insert(orders).values({
      orderNumber: `TMP-${token.slice(0, 12)}`,
      accessToken: token,
      customerId: customer.id,
      phone: input.phone,
      name: input.address.name,
      address: input.address,
      state: input.address.state,
      pincode: input.address.pincode,
      paymentMethod: input.method,
      paymentStatus: "pending",
      status,
      subtotal: t.subtotal,
      discount: t.couponDiscount,
      couponCode: t.couponCode,
      prepaidDiscount: t.prepaidDiscount,
      shippingFee: t.shippingFee,
      codFee: t.codFee,
      total: t.total,
      customerNote: input.customerNote.slice(0, 500),
      source: input.source,
    });
    const id = Number(res[0].insertId);
    const orderNumber = `${commerce.orderPrefix}${1000 + id}`;
    await tx.update(orders).set({ orderNumber }).where(eq(orders.id, id));

    await tx.insert(orderItems).values(
      input.lines.map((l) => ({
        orderId: id,
        productId: l.productId,
        variantId: l.variantId,
        productName: l.productName,
        variantLabel: l.variantLabel,
        sku: l.sku,
        hsnCode: l.hsnCode,
        gstRate: l.gstRate,
        unitPrice: l.unitPrice,
        mrp: l.mrp,
        quantity: l.quantity,
        lineTotal: l.unitPrice * l.quantity,
        weightGrams: l.weightGrams,
      })),
    );
    for (const l of input.lines) {
      await tx
        .update(variants)
        .set({ stock: sql`GREATEST(${variants.stock} - ${l.quantity}, 0)` })
        .where(eq(variants.id, l.variantId));
    }
    if (t.couponCode) {
      await tx
        .update(coupons)
        .set({ usedCount: sql`${coupons.usedCount} + 1` })
        .where(eq(coupons.code, t.couponCode));
    }
    await tx.insert(orderEvents).values({
      orderId: id,
      type: "created",
      message:
        input.method === "cod"
          ? "Order placed with Cash on Delivery — waiting for confirmation"
          : "Order created — waiting for online payment",
      actor: "customer",
    });
    return id;
  });

  return getOrder(orderId);
}

export async function getOrder(id: number) {
  const o = (await db.select().from(orders).where(eq(orders.id, id)).limit(1))[0];
  if (!o) return null;
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, id));
  return { ...o, items };
}
export type FullOrder = NonNullable<Awaited<ReturnType<typeof getOrder>>>;

export async function getOrderByToken(token: string) {
  if (!token || token.length < 10) return null;
  const o = (await db.select({ id: orders.id }).from(orders).where(eq(orders.accessToken, token)).limit(1))[0];
  return o ? getOrder(o.id) : null;
}

export async function getOrderByNumber(orderNumber: string) {
  const o = (await db.select({ id: orders.id }).from(orders).where(eq(orders.orderNumber, orderNumber.trim().toUpperCase())).limit(1))[0];
  return o ? getOrder(o.id) : null;
}

export function toWaContext(o: FullOrder): WaOrderContext {
  return {
    id: o.id,
    orderNumber: o.orderNumber,
    accessToken: o.accessToken,
    name: o.name,
    phone: o.phone,
    total: o.total,
    paymentMethod: o.paymentMethod,
    itemsText: o.items.map((i) => `${i.productName} (${i.variantLabel}) × ${i.quantity}`).join(", "),
    addressText: addressText(o.address),
    courier: o.courier,
    awb: o.awb,
    trackingUrl: o.trackingUrl,
  };
}

export async function notifyOrder(event: WaEvent, orderId: number) {
  const o = await getOrder(orderId);
  if (!o) return;
  const status = await notifyCustomer(event, toWaContext(o));
  if (status === "sent") await addEvent(orderId, "whatsapp", `WhatsApp "${event.replace(/_/g, " ")}" sent`);
}

/** Gives the order a GST invoice number (once). Format: VED/2026-27/0001 */
export async function ensureInvoice(orderId: number) {
  const commerce = await readSetting("commerce");
  return db.transaction(async (tx) => {
    const o = (await tx.select({ inv: orders.invoiceNumber }).from(orders).where(eq(orders.id, orderId)).limit(1).for("update"))[0];
    if (!o) return null;
    if (o.inv) return o.inv;
    const fy = financialYear();
    const name = `invoice:${fy}`;
    await tx.execute(sql`INSERT IGNORE INTO counters (name, value) VALUES (${name}, 0)`);
    await tx.execute(sql`UPDATE counters SET value = value + 1 WHERE name = ${name}`);
    const rows = await tx.execute(sql`SELECT value FROM counters WHERE name = ${name}`);
    const n = Number((rows[0] as unknown as { value: number }[])[0].value);
    const inv = `${commerce.invoicePrefix}/${fy}/${String(n).padStart(4, "0")}`;
    await tx.update(orders).set({ invoiceNumber: inv, invoiceDate: new Date() }).where(eq(orders.id, orderId));
    return inv;
  });
}

/** Marks an online order as paid (idempotent — safe to call from checkout and webhook). */
export async function markPaid(orderId: number, paymentId: string, via: string) {
  const changed = await db
    .update(orders)
    .set({
      paymentStatus: "paid",
      razorpayPaymentId: paymentId,
      // a payment that arrives for a cancelled order keeps it cancelled (refund it from Razorpay)
      status: sql`IF(${orders.status} = 'cancelled', 'cancelled', IF(${orders.status} IN ('pending_payment','awaiting_confirmation'), 'confirmed', ${orders.status}))`,
      confirmedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(and(eq(orders.id, orderId), sql`${orders.paymentStatus} <> 'paid'`));
  const affected = Number((changed[0] as { affectedRows?: number }).affectedRows ?? 0);
  if (!affected) return false;
  await addEvent(orderId, "payment", `Payment received online (${paymentId}) via ${via}`);
  await ensureInvoice(orderId);
  await notifyOrder("payment_received", orderId);
  return true;
}

/** Puts stock back for a cancelled order. */
export async function restock(orderId: number) {
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
  for (const i of items) {
    await db.update(variants).set({ stock: sql`${variants.stock} + ${i.quantity}` }).where(eq(variants.id, i.variantId));
  }
}

const STATUS_EVENT: Partial<Record<OrderStatus, WaEvent>> = {
  confirmed: "order_confirmed",
  shipped: "order_shipped",
  delivered: "order_delivered",
  cancelled: "order_cancelled",
};

/**
 * Changes an order's status, records it on the timeline, and sends the
 * matching WhatsApp message. Returns false if the change is not allowed.
 */
export async function changeStatus(
  orderId: number,
  next: OrderStatus,
  actor: string,
  opts: { reason?: string; notify?: boolean } = {},
) {
  const o = await getOrder(orderId);
  if (!o || o.status === next) return false;
  if (o.status === "cancelled" || o.status === "rto") return false;
  const now = new Date();
  const patch: Partial<typeof orders.$inferInsert> = { status: next, updatedAt: now };
  if (next === "confirmed") patch.confirmedAt = now;
  if (next === "shipped") patch.shippedAt = now;
  if (next === "delivered") {
    patch.deliveredAt = now;
    if (o.paymentMethod === "cod") patch.paymentStatus = "paid";
  }
  if (next === "cancelled") {
    patch.cancelledAt = now;
    patch.cancelReason = opts.reason?.slice(0, 255) || null;
  }
  await db.update(orders).set(patch).where(eq(orders.id, orderId));
  await addEvent(
    orderId,
    "status",
    `Status changed to ${next.replace(/_/g, " ")}${opts.reason ? ` — ${opts.reason}` : ""}`,
    actor,
  );
  if (next === "cancelled" || next === "rto") await restock(orderId);
  if (next === "confirmed" || next === "shipped") await ensureInvoice(orderId);
  const event = STATUS_EVENT[next];
  if (event && opts.notify !== false) {
    // a prepaid order was already told "payment received", so skip the extra "confirmed"
    if (!(next === "confirmed" && o.paymentMethod === "online")) await notifyOrder(event, orderId);
  }
  return true;
}
