"use server";

import { revalidatePath } from "next/cache";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { ORDER_STATUSES, orders, type OrderStatus } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { INDIAN_STATES, isPincode } from "@/lib/india";
import { addEvent, changeStatus, getOrder, notifyOrder } from "@/lib/orders";
import { assignAwb, createShiprocketOrder, shiprocketConfigured, shiprocketTrackingUrl } from "@/lib/shiprocket";
import type { WaEvent } from "@/lib/whatsapp";
import type { ActionResult } from "@/components/admin/ui";

const id = (fd: FormData) => Number(fd.get("orderId"));

function refresh(orderId?: number) {
  revalidatePath("/admin", "layout");
  if (orderId) revalidatePath(`/admin/orders/${orderId}`);
}

/** Moves an order to a new status (with WhatsApp notification). */
export async function setStatus(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const orderId = id(fd);
  const next = String(fd.get("status")) as OrderStatus;
  if (!ORDER_STATUSES.includes(next)) return { error: "Unknown status" };
  const reason = String(fd.get("reason") ?? "").trim();
  const notify = fd.get("notify") !== "off";
  const o = await getOrder(orderId);
  if (!o) return { error: "Order not found" };
  if (next === "shipped" && !o.awb) return { error: "Add the AWB / tracking number first (or push to Shiprocket)." };
  const ok = await changeStatus(orderId, next, admin.name, { reason, notify });
  refresh(orderId);
  return ok ? { ok: true, message: "Status updated" } : { error: "This change is not allowed for the current status." };
}

/** Quick COD actions from the "To confirm" list. */
export async function codAction(fd: FormData) {
  const admin = await requireAdmin();
  const orderId = id(fd);
  const what = String(fd.get("what"));
  const o = await getOrder(orderId);
  if (!o || o.status !== "awaiting_confirmation") return refresh(orderId);
  if (what === "confirm") {
    await changeStatus(orderId, "confirmed", admin.name, { reason: "confirmed on call" });
  } else if (what === "no_answer") {
    await db.update(orders).set({ callAttempts: sql`${orders.callAttempts} + 1`, updatedAt: new Date() }).where(eq(orders.id, orderId));
    await addEvent(orderId, "call", `Call attempt ${o.callAttempts + 1}: not reachable`, admin.name);
  } else if (what === "cancel") {
    await changeStatus(orderId, "cancelled", admin.name, { reason: String(fd.get("reason") || "customer not reachable / declined") });
  }
  refresh(orderId);
}

export async function logCall(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const orderId = id(fd);
  const outcome = String(fd.get("outcome") ?? "");
  const note = String(fd.get("note") ?? "").trim().slice(0, 400);
  if (!outcome) return { error: "Pick the call outcome" };
  await db.update(orders).set({ callAttempts: sql`${orders.callAttempts} + 1`, updatedAt: new Date() }).where(eq(orders.id, orderId));
  await addEvent(orderId, "call", `Call: ${outcome}${note ? ` — ${note}` : ""}`, admin.name);
  refresh(orderId);
  return { ok: true, message: "Call logged" };
}

export async function saveNote(_: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireAdmin();
  const orderId = id(fd);
  await db.update(orders).set({ internalNote: String(fd.get("note") ?? "").slice(0, 5000), updatedAt: new Date() }).where(eq(orders.id, orderId));
  refresh(orderId);
  return { ok: true, message: "Note saved" };
}

const AddressSchema = z.object({
  name: z.string().trim().min(2).max(120),
  line1: z.string().trim().min(3).max(200),
  line2: z.string().trim().max(200).default(""),
  landmark: z.string().trim().max(120).default(""),
  city: z.string().trim().min(2).max(80),
  state: z.string().refine((s) => INDIAN_STATES.some((x) => x.name === s), "Pick a state"),
  pincode: z.string().trim().refine(isPincode, "Enter a valid 6-digit pincode"),
});

export async function saveAddress(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const orderId = id(fd);
  const parsed = AddressSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the address" };
  const a = parsed.data;
  await db.update(orders).set({ address: a, name: a.name, state: a.state, pincode: a.pincode, updatedAt: new Date() }).where(eq(orders.id, orderId));
  await addEvent(orderId, "address", "Address updated", admin.name);
  refresh(orderId);
  return { ok: true, message: "Address saved" };
}

export async function saveShipping(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const orderId = id(fd);
  const awb = String(fd.get("awb") ?? "").trim().slice(0, 60);
  const courier = String(fd.get("courier") ?? "").trim().slice(0, 80);
  let trackingUrl = String(fd.get("trackingUrl") ?? "").trim().slice(0, 500);
  if (trackingUrl && !/^https?:\/\//.test(trackingUrl)) return { error: "Tracking link must start with https://" };
  if (awb && !trackingUrl) trackingUrl = shiprocketTrackingUrl(awb);
  await db.update(orders).set({ awb: awb || null, courier: courier || null, trackingUrl: trackingUrl || null, updatedAt: new Date() }).where(eq(orders.id, orderId));
  await addEvent(orderId, "shipping", `Tracking saved: ${courier || "courier"} ${awb}`.trim(), admin.name);
  if (fd.get("markShipped") === "on" && awb) await changeStatus(orderId, "shipped", admin.name);
  refresh(orderId);
  return { ok: true, message: "Tracking saved" };
}

export async function pushToShiprocket(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!shiprocketConfigured()) return { error: "Shiprocket is not connected. Add SHIPROCKET_EMAIL and SHIPROCKET_PASSWORD to .env." };
  const orderId = id(fd);
  const o = await getOrder(orderId);
  if (!o) return { error: "Order not found" };
  if (!["confirmed", "packed"].includes(o.status)) return { error: "Confirm the order before shipping it." };
  try {
    let shipmentId = o.shiprocketShipmentId;
    if (!shipmentId) {
      const weight = o.items.reduce((s, i) => s + (i.weightGrams || 100) * i.quantity, 0) / 1000 + 0.05;
      const r = await createShiprocketOrder({
        orderNumber: o.orderNumber,
        createdAt: o.createdAt,
        name: o.name,
        phone: o.phone,
        email: `${o.phone}@customers.vedyana.com`,
        address: o.address,
        paymentMethod: o.paymentStatus === "paid" ? "online" : "cod",
        items: o.items.map((i) => ({ name: `${i.productName} ${i.variantLabel}`, sku: i.sku, units: i.quantity, sellingPrice: i.unitPrice / 100, hsn: i.hsnCode, taxRate: Number(i.gstRate) })),
        subTotal: o.subtotal / 100,
        discount: (o.discount + o.prepaidDiscount) / 100,
        shippingCharges: o.shippingFee / 100,
        codCharges: o.codFee / 100,
        weightKg: weight,
      });
      shipmentId = r.shipmentId;
      await db.update(orders).set({ shiprocketOrderId: r.orderId, shiprocketShipmentId: r.shipmentId, updatedAt: new Date() }).where(eq(orders.id, orderId));
      await addEvent(orderId, "shipping", `Pushed to Shiprocket (order ${r.orderId})`, admin.name);
    }
    if (fd.get("assign") === "on") {
      const a = await assignAwb(shipmentId);
      await db.update(orders).set({ awb: a.awb, courier: a.courier, trackingUrl: shiprocketTrackingUrl(a.awb), status: "packed", updatedAt: new Date() }).where(eq(orders.id, orderId));
      await addEvent(orderId, "shipping", `AWB ${a.awb} assigned (${a.courier})`, admin.name);
    }
    refresh(orderId);
    return { ok: true, message: "Sent to Shiprocket. Schedule the pickup in Shiprocket; the order will move to Shipped automatically." };
  } catch (e) {
    refresh(orderId);
    return { error: e instanceof Error ? e.message : "Shiprocket error" };
  }
}

export async function resendMessage(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const orderId = id(fd);
  const event = String(fd.get("event")) as WaEvent;
  await notifyOrder(event, orderId);
  await addEvent(orderId, "whatsapp", `Automated message "${event.replace(/_/g, " ")}" requested`, admin.name);
  refresh(orderId);
  return { ok: true, message: "Sent to the WhatsApp provider. Check the message log below." };
}

export async function markRefunded(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const orderId = id(fd);
  const ref = String(fd.get("ref") ?? "").trim().slice(0, 200);
  await db.update(orders).set({ paymentStatus: "refunded", updatedAt: new Date() }).where(eq(orders.id, orderId));
  await addEvent(orderId, "payment", `Marked as refunded${ref ? ` (${ref})` : ""}`, admin.name);
  refresh(orderId);
  return { ok: true, message: "Marked as refunded" };
}
