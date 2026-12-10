import { eq } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { addEvent, getOrder, markPaid } from "@/lib/orders";
import { verifyWebhookSignature } from "@/lib/razorpay";

/**
 * Razorpay → Settings → Webhooks
 *   URL:    https://vedyana.com/api/razorpay/webhook
 *   Events: payment.captured, order.paid, payment.failed
 * Makes sure an order is marked paid even if the customer closed the browser.
 */
export async function POST(request: Request) {
  const raw = await request.text();
  const sig = request.headers.get("x-razorpay-signature") || "";
  if (!verifyWebhookSignature(raw, sig)) return new Response("invalid signature", { status: 401 });

  let body: {
    event: string;
    payload?: {
      payment?: { entity?: { id: string; order_id: string; amount: number; error_description?: string } };
      order?: { entity?: { id: string } };
    };
  };
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response("bad json", { status: 400 });
  }

  const payment = body.payload?.payment?.entity;
  const rzpOrderId = payment?.order_id || body.payload?.order?.entity?.id;
  if (!rzpOrderId) return Response.json({ ok: true });
  const row = (await db.select({ id: orders.id }).from(orders).where(eq(orders.razorpayOrderId, rzpOrderId)).limit(1))[0];
  if (!row) return Response.json({ ok: true, note: "order not found" });

  if ((body.event === "payment.captured" || body.event === "order.paid") && payment?.id) {
    const order = await getOrder(row.id);
    if (order && order.paymentMethod === "cod") {
      // COD order paid online through "Pay online instead": the amount Razorpay took is the new total
      await db.update(orders).set({ paymentMethod: "online", codFee: 0, shippingFee: 0, total: payment.amount }).where(eq(orders.id, row.id));
      await addEvent(row.id, "payment", "Customer paid online instead of cash on delivery", "razorpay");
    }
    await markPaid(row.id, payment.id, "Razorpay webhook");
  } else if (body.event === "payment.failed") {
    await addEvent(row.id, "payment", `Online payment attempt failed${payment?.error_description ? `: ${payment.error_description}` : ""}`, "razorpay");
  }
  return Response.json({ ok: true });
}
