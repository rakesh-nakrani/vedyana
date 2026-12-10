"use server";

import { after } from "next/server";
import { redirect } from "next/navigation";
import { and, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { contactMessages, orders } from "@/db/schema";
import { INDIAN_STATES, isPincode, normalizePhone } from "@/lib/india";
import { computeTotals, type PaymentMethod } from "@/lib/pricing";
import { readSetting } from "@/lib/data";
import {
  addEvent,
  changeStatus,
  createOrder,
  findCoupon,
  getOrderByNumber,
  getOrderByToken,
  markPaid,
  notifyOrder,
  priceCart,
  quote,
  type FullOrder,
} from "@/lib/orders";
import { createRazorpayOrder, razorpayConfigured, razorpayKeyId, verifyPaymentSignature } from "@/lib/razorpay";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const lineSchema = z.array(z.object({ variantId: z.number().int().positive(), quantity: z.number().int().min(1).max(20) })).max(20);

/* ------------------------------------------------------------------ quote */

export async function getQuote(input: { lines: { variantId: number; quantity: number }[]; method: PaymentMethod; coupon: string }) {
  const lines = lineSchema.safeParse(input.lines);
  if (!lines.success) return { ok: false as const, error: "Invalid cart" };
  const { priced, totals, coupon } = await quote(lines.data, input.method === "cod" ? "cod" : "online", input.coupon || "");
  return {
    ok: true as const,
    lines: priced.map((p) => ({
      variantId: p.variantId,
      productName: p.productName,
      variantLabel: p.variantLabel,
      unitPrice: p.unitPrice,
      mrp: p.mrp,
      quantity: p.quantity,
      stock: p.stock,
    })),
    totals,
    couponError: coupon.error,
    onlineAvailable: razorpayConfigured(),
  };
}

/* ------------------------------------------------------------ place order */

const addressSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name").max(80),
  line1: z.string().trim().min(4, "Please enter your house / flat and street").max(150),
  line2: z.string().trim().max(150).default(""),
  landmark: z.string().trim().max(100).default(""),
  city: z.string().trim().min(2, "Please enter your city").max(60),
  state: z.string().refine((s) => INDIAN_STATES.some((x) => x.name === s), "Please choose your state"),
  pincode: z.string().trim().refine(isPincode, "Please enter a valid 6-digit pincode"),
});

const placeSchema = z.object({
  phone: z.string(),
  address: addressSchema,
  method: z.enum(["online", "cod"]),
  coupon: z.string().max(40).default(""),
  note: z.string().max(500).default(""),
  whatsappOptIn: z.boolean().default(true),
  lines: lineSchema,
  source: z.record(z.string(), z.string().max(200)).nullable().default(null),
});

export type PlaceOrderResult =
  | { ok: false; error: string; field?: string }
  | {
      ok: true;
      orderNumber: string;
      token: string;
      method: PaymentMethod;
      total: number;
      razorpay?: RazorpayCheckout;
    };

export type RazorpayCheckout = {
  key: string;
  orderId: string;
  amount: number;
  name: string;
  description: string;
  prefill: { name: string; contact: string };
  notes: Record<string, string>;
};

function rzpCheckout(o: Pick<FullOrder, "orderNumber" | "name" | "phone">, rzpOrderId: string, amount: number): RazorpayCheckout {
  return {
    key: razorpayKeyId(),
    orderId: rzpOrderId,
    amount,
    name: "Vedyana",
    description: `Order ${o.orderNumber}`,
    prefill: { name: o.name, contact: `+91${o.phone}` },
    notes: { order_number: o.orderNumber },
  };
}

export async function placeOrder(raw: unknown): Promise<PlaceOrderResult> {
  const parsed = placeSchema.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: issue?.message || "Please check your details", field: issue?.path.join(".") };
  }
  const input = parsed.data;
  const phone = normalizePhone(input.phone);
  if (!phone) return { ok: false, error: "Please enter a valid 10-digit mobile number", field: "phone" };

  const ip = await clientIp();
  if (!(await rateLimit(`order:${ip}`, 15, 3600))) return { ok: false, error: "Too many attempts. Please wait a few minutes or WhatsApp us." };

  const priced = await priceCart(input.lines);
  if (!priced.length) return { ok: false, error: "Your cart is empty" };
  const out = priced.find((p) => p.stock < p.quantity);
  if (out) return { ok: false, error: `Sorry, ${out.productName} (${out.variantLabel}) has only ${Math.max(0, out.stock)} left` };

  const [commerce, coupon] = await Promise.all([readSetting("commerce"), findCoupon(input.coupon)]);
  if (input.coupon && coupon.error) return { ok: false, error: coupon.error, field: "coupon" };
  const totals = computeTotals(priced, commerce, coupon.rule, input.method);
  if (input.method === "cod" && !totals.codAllowed) return { ok: false, error: totals.codBlockedReason ?? "COD unavailable" };
  if (input.method === "online" && !razorpayConfigured())
    return { ok: false, error: "Online payment is not set up yet. Please choose Cash on Delivery." };

  const order = await createOrder({
    phone,
    address: input.address,
    method: input.method,
    lines: priced,
    totals,
    customerNote: input.note,
    whatsappOptIn: input.whatsappOptIn,
    source: input.source,
  });
  if (!order) return { ok: false, error: "Could not create your order. Please try again." };

  if (input.method === "cod") {
    after(() => notifyOrder("cod_confirmation", order.id));
    return { ok: true, orderNumber: order.orderNumber, token: order.accessToken, method: "cod", total: order.total };
  }

  try {
    const rzp = await createRazorpayOrder(order.total, order.orderNumber, { order_number: order.orderNumber, phone });
    await db.update(orders).set({ razorpayOrderId: rzp.id }).where(eq(orders.id, order.id));
    return {
      ok: true,
      orderNumber: order.orderNumber,
      token: order.accessToken,
      method: "online",
      total: order.total,
      razorpay: rzpCheckout(order, rzp.id, order.total),
    };
  } catch (e) {
    await addEvent(order.id, "payment", `Could not start Razorpay payment: ${e instanceof Error ? e.message : e}`);
    return { ok: false, error: "Could not start the payment. Please try again or choose Cash on Delivery." };
  }
}

/* ---------------------------------------------------------- verify payment */

export async function verifyPayment(input: { token: string; razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) {
  const order = await getOrderByToken(input.token);
  if (!order) return { ok: false, error: "Order not found" };
  if (order.razorpayOrderId !== input.razorpay_order_id) return { ok: false, error: "Payment does not match this order" };
  if (!verifyPaymentSignature(input.razorpay_order_id, input.razorpay_payment_id, input.razorpay_signature)) {
    await addEvent(order.id, "payment", "Payment signature check failed", "customer");
    return { ok: false, error: "We could not verify the payment. If money was deducted, it will be confirmed automatically within a few minutes." };
  }
  if (order.paymentMethod === "cod") await applyOnlineTotals(order);
  await markPaid(order.id, input.razorpay_payment_id, "checkout");
  return { ok: true, orderNumber: order.orderNumber };
}

/** When a COD order is paid online, apply prepaid pricing (free shipping, prepaid discount, no COD fee). */
async function onlineTotalsFor(order: FullOrder) {
  const commerce = await readSetting("commerce");
  const lines = order.items.map((i) => ({ variantId: i.variantId, unitPrice: i.unitPrice, mrp: i.mrp, quantity: i.quantity }));
  const coupon = order.couponCode ? (await findCoupon(order.couponCode)).rule : null;
  const t = computeTotals(lines, commerce, coupon, "online");
  // keep the discount the customer already had if the coupon has since expired
  const discount = order.couponCode && !coupon ? order.discount : t.couponDiscount;
  const total = Math.max(0, t.subtotal - discount - t.prepaidDiscount + t.shippingFee);
  return { discount, prepaidDiscount: t.prepaidDiscount, shippingFee: t.shippingFee, total };
}

async function applyOnlineTotals(order: FullOrder) {
  const t = await onlineTotalsFor(order);
  await db
    .update(orders)
    .set({ paymentMethod: "online", discount: t.discount, prepaidDiscount: t.prepaidDiscount, shippingFee: t.shippingFee, codFee: 0, total: t.total })
    .where(eq(orders.id, order.id));
  await addEvent(order.id, "payment", "Customer switched from Cash on Delivery to online payment", "customer");
}

/** Starts (or restarts) an online payment for an unpaid order — also used to convert COD → prepaid. */
export async function payOnline(token: string): Promise<{ ok: true; razorpay: RazorpayCheckout } | { ok: false; error: string }> {
  const order = await getOrderByToken(token);
  if (!order) return { ok: false, error: "Order not found" };
  if (order.paymentStatus === "paid") return { ok: false, error: "This order is already paid" };
  if (!["pending_payment", "awaiting_confirmation", "confirmed"].includes(order.status))
    return { ok: false, error: "This order can no longer be paid online" };
  if (!razorpayConfigured()) return { ok: false, error: "Online payment is not available right now" };
  const amount = order.paymentMethod === "cod" ? (await onlineTotalsFor(order)).total : order.total;
  try {
    const rzp = await createRazorpayOrder(amount, order.orderNumber, { order_number: order.orderNumber, phone: order.phone });
    await db.update(orders).set({ razorpayOrderId: rzp.id }).where(eq(orders.id, order.id));
    return { ok: true, razorpay: rzpCheckout(order, rzp.id, amount) };
  } catch {
    return { ok: false, error: "Could not start the payment. Please try again." };
  }
}

/** Customer gave up on online payment → place it as Cash on Delivery instead. */
export async function switchToCod(token: string) {
  const order = await getOrderByToken(token);
  if (!order || order.status !== "pending_payment" || order.paymentStatus === "paid") return { ok: false, error: "This order cannot be changed" };
  const commerce = await readSetting("commerce");
  const lines = order.items.map((i) => ({ variantId: i.variantId, unitPrice: i.unitPrice, mrp: i.mrp, quantity: i.quantity }));
  const coupon = order.couponCode ? (await findCoupon(order.couponCode)).rule : null;
  const t = computeTotals(lines, commerce, coupon, "cod");
  if (!t.codAllowed) return { ok: false, error: t.codBlockedReason ?? "Cash on delivery is not available" };
  await db
    .update(orders)
    .set({
      paymentMethod: "cod",
      status: "awaiting_confirmation",
      discount: t.couponDiscount,
      couponCode: t.couponCode,
      prepaidDiscount: 0,
      shippingFee: t.shippingFee,
      codFee: t.codFee,
      total: t.total,
      updatedAt: new Date(),
    })
    .where(eq(orders.id, order.id));
  await addEvent(order.id, "payment", "Customer chose Cash on Delivery after online payment was not completed", "customer");
  after(() => notifyOrder("cod_confirmation", order.id));
  return { ok: true, orderNumber: order.orderNumber };
}

/* -------------------------------------------- customer self-service (token) */

export async function confirmCodOrder(token: string) {
  const order = await getOrderByToken(token);
  if (!order) return { ok: false, error: "Order not found" };
  if (order.status !== "awaiting_confirmation") return { ok: true, already: true };
  await changeStatus(order.id, "confirmed", "customer (confirmation link)");
  return { ok: true };
}

export async function cancelByCustomer(token: string, reason: string) {
  const order = await getOrderByToken(token);
  if (!order) return { ok: false, error: "Order not found" };
  if (!["pending_payment", "awaiting_confirmation", "confirmed"].includes(order.status))
    return { ok: false, error: "This order has already been packed or shipped. Please WhatsApp us for help." };
  await changeStatus(order.id, "cancelled", "customer", { reason: reason.slice(0, 200) || "Cancelled by customer" });
  return { ok: true };
}

export async function updateAddressByCustomer(token: string, raw: unknown) {
  const order = await getOrderByToken(token);
  if (!order) return { ok: false, error: "Order not found" };
  if (!["pending_payment", "awaiting_confirmation", "confirmed"].includes(order.status))
    return { ok: false, error: "The order is already packed — please WhatsApp us to change the address." };
  const parsed = addressSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the address" };
  const a = parsed.data;
  await db.update(orders).set({ address: a, name: a.name, state: a.state, pincode: a.pincode, updatedAt: new Date() }).where(eq(orders.id, order.id));
  await addEvent(order.id, "address", "Customer updated the delivery address", "customer");
  return { ok: true };
}

/* ------------------------------------------------------------------ track */

export async function trackOrder(_prev: { error?: string } | undefined, fd: FormData): Promise<{ error?: string }> {
  const ip = await clientIp();
  if (!(await rateLimit(`track:${ip}`, 20, 3600))) return { error: "Too many attempts. Please try again later." };
  const phone = normalizePhone(String(fd.get("phone") || ""));
  let num = String(fd.get("order") || "").trim().toUpperCase().replace(/^#/, "");
  if (!phone) return { error: "Please enter the 10-digit mobile number used for the order" };
  if (num) {
    const o = await getOrderByNumber(num);
    if (!o || o.phone !== phone) return { error: "We couldn't find an order with these details" };
    redirect(`/order/${o.orderNumber}?t=${o.accessToken}`);
  }
  // no order number: open the latest order for this phone
  const latest = await db
    .select({ n: orders.orderNumber, t: orders.accessToken })
    .from(orders)
    .where(and(eq(orders.phone, phone), inArray(orders.status, ["awaiting_confirmation", "confirmed", "packed", "shipped", "delivered", "cancelled", "rto", "pending_payment"])))
    .orderBy(desc(orders.id))
    .limit(1);
  const last = latest[0];
  if (!last) return { error: "No orders found for this mobile number" };
  num = last.n;
  redirect(`/order/${num}?t=${last.t}`);
}

/* ---------------------------------------------------------------- contact */

export async function sendContactMessage(_prev: { ok?: boolean; error?: string } | undefined, fd: FormData) {
  if (String(fd.get("website") || "")) return { ok: true };
  const ip = await clientIp();
  if (!(await rateLimit(`contact:${ip}`, 5, 3600))) return { error: "Too many messages. Please WhatsApp us instead." };
  const name = String(fd.get("name") || "").trim().slice(0, 80);
  const phone = normalizePhone(String(fd.get("phone") || ""));
  const message = String(fd.get("message") || "").trim().slice(0, 2000);
  if (name.length < 2) return { error: "Please enter your name" };
  if (!phone) return { error: "Please enter a valid 10-digit mobile number" };
  if (message.length < 5) return { error: "Please write your message" };
  await db.insert(contactMessages).values({ name, phone, message });
  return { ok: true };
}
