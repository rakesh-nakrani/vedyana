"use client";
/** Sends an analytics event to GA4 and Meta Pixel when they are configured. */
type W = Window & { gtag?: (...a: unknown[]) => void; fbq?: (...a: unknown[]) => void };

export function track(event: "view_item" | "add_to_cart" | "begin_checkout" | "purchase", data: { value: number; items?: { id: string; name: string; quantity: number; price: number }[]; orderId?: string }) {
  const w = window as W;
  const value = data.value / 100;
  try {
    w.gtag?.("event", event, {
      currency: "INR",
      value,
      transaction_id: data.orderId,
      items: data.items?.map((i) => ({ item_id: i.id, item_name: i.name, quantity: i.quantity, price: i.price / 100 })),
    });
    const fb = { view_item: "ViewContent", add_to_cart: "AddToCart", begin_checkout: "InitiateCheckout", purchase: "Purchase" }[event];
    w.fbq?.("track", fb, {
      currency: "INR",
      value,
      content_type: "product",
      content_ids: data.items?.map((i) => i.id),
    }, data.orderId ? { eventID: data.orderId } : undefined);
  } catch {
    /* analytics must never break the page */
  }
}
