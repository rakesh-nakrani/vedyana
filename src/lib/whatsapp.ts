import "server-only";
import crypto from "node:crypto";
import { db } from "@/db";
import { messageLog } from "@/db/schema";
import { formatINR } from "./money";
import { siteUrl } from "./site";

/**
 * WhatsApp automation.
 *
 * Every customer touch-point is an "event". The text for each event is defined
 * once below and is used in three places:
 *   1. Automatic sending (WHATSAPP_PROVIDER=webhook or meta)
 *   2. The one-click "Send on WhatsApp" buttons in the admin (opens wa.me)
 *   3. The message log in the admin
 *
 * See docs/WHATSAPP.md for setting up a provider and the template list.
 */

export type WaEvent =
  | "cod_confirmation"
  | "order_confirmed"
  | "payment_received"
  | "order_shipped"
  | "order_delivered"
  | "order_cancelled"
  | "payment_pending";

export type WaOrderContext = {
  id: number;
  orderNumber: string;
  accessToken: string;
  name: string;
  phone: string;
  total: number;
  paymentMethod: "cod" | "online";
  itemsText: string;
  addressText: string;
  courier?: string | null;
  awb?: string | null;
  trackingUrl?: string | null;
};

export const orderLinks = (o: Pick<WaOrderContext, "orderNumber" | "accessToken">) => {
  const base = siteUrl();
  return {
    confirm: `${base}/c/${o.accessToken}`,
    order: `${base}/order/${o.orderNumber}?t=${o.accessToken}`,
    invoice: `${base}/order/${o.orderNumber}/invoice?t=${o.accessToken}`,
    review: `${base}/review/${o.accessToken}`,
    pay: `${base}/order/${o.orderNumber}?t=${o.accessToken}&pay=1`,
  };
};

const first = (name: string) => name.trim().split(/\s+/)[0] || "there";

/** Ordered parameters for each event: used by Meta templates ({{1}}, {{2}} ...). */
export function eventParams(event: WaEvent, o: WaOrderContext): string[] {
  const l = orderLinks(o);
  const total = formatINR(o.total);
  switch (event) {
    case "cod_confirmation":
      return [first(o.name), o.orderNumber, o.itemsText, total, o.addressText, l.confirm];
    case "order_confirmed":
      return [first(o.name), o.orderNumber, l.order];
    case "payment_received":
      return [first(o.name), total, o.orderNumber, l.order];
    case "order_shipped":
      return [first(o.name), o.orderNumber, o.courier || "our courier partner", o.trackingUrl || l.order];
    case "order_delivered":
      return [first(o.name), o.orderNumber, l.review];
    case "order_cancelled":
      return [first(o.name), o.orderNumber];
    case "payment_pending":
      return [first(o.name), o.orderNumber, l.pay];
  }
}

/** Plain text version (wa.me links and webhook providers that send free text). */
export function eventText(event: WaEvent, o: WaOrderContext): string {
  const p = eventParams(event, o);
  switch (event) {
    case "cod_confirmation":
      return `Namaste ${p[0]} 🙏\nThank you for ordering from Vedyana!\n\nOrder: ${p[1]}\nItems: ${p[2]}\nAmount (Cash on Delivery): ${p[3]}\nDelivery address: ${p[4]}\n\nPlease tap below to confirm your order and address so we can dispatch it today:\n${p[5]}`;
    case "order_confirmed":
      return `Hi ${p[0]}, your Vedyana order ${p[1]} is confirmed ✅\nWe'll pack it with care and share tracking details as soon as it ships.\n\nOrder details: ${p[2]}`;
    case "payment_received":
      return `Hi ${p[0]}, we've received your payment of ${p[1]} for order ${p[2]} ✅\nYour order is being packed and will ship within 24–48 hours.\n\nOrder details: ${p[3]}`;
    case "order_shipped":
      return `Good news ${p[0]}! 📦 Your Vedyana order ${p[1]} has been shipped via ${p[2]}.\nTrack it here: ${p[3]}`;
    case "order_delivered":
      return `Hi ${p[0]}, your Vedyana order ${p[1]} has been delivered 🌿\nWe'd love to hear how you like it — share a quick review (photos welcome!):\n${p[2]}`;
    case "order_cancelled":
      return `Hi ${p[0]}, your Vedyana order ${p[1]} has been cancelled. If this was a mistake, just reply to this message and we'll help you right away.`;
    case "payment_pending":
      return `Hi ${p[0]}, your Vedyana order ${p[1]} is waiting for payment. Complete it here: ${p[2]}\nOr reply to this message and we'll help.`;
  }
}

export const waLink = (phone: string, text: string) =>
  `https://wa.me/91${phone}?text=${encodeURIComponent(text)}`;

export function whatsappProvider(): "none" | "webhook" | "meta" {
  const p = (process.env.WHATSAPP_PROVIDER || "none").toLowerCase();
  return p === "webhook" || p === "meta" ? p : "none";
}

async function sendWebhook(event: WaEvent, o: WaOrderContext) {
  const url = process.env.WHATSAPP_WEBHOOK_URL;
  if (!url) throw new Error("WHATSAPP_WEBHOOK_URL is not set");
  const body = JSON.stringify({
    event,
    template: `vedyana_${event}`,
    phone: `91${o.phone}`,
    name: o.name,
    first_name: first(o.name),
    order_number: o.orderNumber,
    total: o.total / 100,
    payment_method: o.paymentMethod,
    items: o.itemsText,
    address: o.addressText,
    courier: o.courier ?? null,
    awb: o.awb ?? null,
    tracking_url: o.trackingUrl ?? null,
    links: orderLinks(o),
    params: eventParams(event, o),
    text: eventText(event, o),
  });
  const sig = crypto
    .createHmac("sha256", process.env.WHATSAPP_WEBHOOK_SECRET || "")
    .update(body)
    .digest("hex");
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Vedyana-Signature": sig },
    body,
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Webhook HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return `HTTP ${res.status}`;
}

async function sendMeta(event: WaEvent, o: WaOrderContext) {
  const token = process.env.META_WA_TOKEN;
  const phoneId = process.env.META_WA_PHONE_NUMBER_ID;
  if (!token || !phoneId) throw new Error("META_WA_TOKEN / META_WA_PHONE_NUMBER_ID not set");
  const res = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: `91${o.phone}`,
      type: "template",
      template: {
        name: `vedyana_${event}`,
        language: { code: process.env.META_WA_TEMPLATE_LANG || "en" },
        components: [
          {
            type: "body",
            parameters: eventParams(event, o).map((t) => ({ type: "text", text: t.replace(/\s*\n\s*/g, " ") })),
          },
        ],
      },
    }),
    cache: "no-store",
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Meta HTTP ${res.status}: ${text.slice(0, 300)}`);
  return text.slice(0, 200);
}

/**
 * Sends (or logs) a WhatsApp message for an order event. Never throws: a
 * failed message must not break checkout. Call it inside `after()`.
 */
export async function notifyCustomer(event: WaEvent, o: WaOrderContext) {
  const provider = whatsappProvider();
  let status: "sent" | "failed" | "skipped" = "skipped";
  let detail = "No WhatsApp provider configured — send manually from the order page.";
  try {
    if (provider === "webhook") {
      detail = await sendWebhook(event, o);
      status = "sent";
    } else if (provider === "meta") {
      detail = await sendMeta(event, o);
      status = "sent";
    }
  } catch (e) {
    status = "failed";
    detail = e instanceof Error ? e.message : String(e);
  }
  try {
    await db.insert(messageLog).values({ orderId: o.id, event, phone: o.phone, provider, status, detail });
  } catch {
    /* logging must never break the request */
  }
  return status;
}
