import { eq } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { addEvent, changeStatus } from "@/lib/orders";
import { shiprocketTrackingUrl } from "@/lib/shiprocket";

/**
 * Shiprocket → Settings → API → Webhooks
 *   URL:    https://vedyana.com/api/shiprocket/webhook
 *   Token:  same value as SHIPROCKET_WEBHOOK_TOKEN (sent as the x-api-key header)
 * Moves orders to Shipped / Delivered / RTO automatically and stores the AWB.
 */
export async function POST(request: Request) {
  const expected = process.env.SHIPROCKET_WEBHOOK_TOKEN;
  if (!expected || request.headers.get("x-api-key") !== expected) return new Response("unauthorized", { status: 401 });

  let b: { awb?: string | number; order_id?: string; sr_order_id?: number; current_status?: string; shipment_status?: string; courier_name?: string };
  try {
    b = await request.json();
  } catch {
    return Response.json({ ok: true });
  }
  const orderNumber = String(b.order_id || "").trim();
  if (!orderNumber) return Response.json({ ok: true });
  const o = (await db.select().from(orders).where(eq(orders.orderNumber, orderNumber)).limit(1))[0];
  if (!o) return Response.json({ ok: true });

  const status = String(b.current_status || b.shipment_status || "").toUpperCase();
  const awb = b.awb ? String(b.awb) : null;
  if (awb && awb !== o.awb) {
    await db
      .update(orders)
      .set({ awb, courier: b.courier_name || o.courier, trackingUrl: shiprocketTrackingUrl(awb) })
      .where(eq(orders.id, o.id));
  }

  const actor = "Shiprocket";
  if (/DELIVERED/.test(status) && !/RTO/.test(status)) await changeStatus(o.id, "delivered", actor);
  else if (/RTO/.test(status) && /DELIVERED/.test(status)) await changeStatus(o.id, "rto", actor, { reason: "Returned to origin by courier" });
  else if (/(PICKED UP|IN TRANSIT|SHIPPED|OUT FOR DELIVERY)/.test(status) && ["confirmed", "packed"].includes(o.status))
    await changeStatus(o.id, "shipped", actor);
  else if (status) await addEvent(o.id, "courier", `Courier update: ${status.toLowerCase()}`, actor);

  return Response.json({ ok: true });
}
