/**
 * Order total calculation. Pure function shared by the browser (instant
 * preview) and the server (the authoritative price when an order is placed).
 */
import type { CommerceSettings } from "./settings-defaults";

export type PaymentMethod = "online" | "cod";

export type PricedLine = { variantId: number; unitPrice: number; mrp: number; quantity: number };

export type CouponRule = {
  code: string;
  type: "percent" | "flat";
  value: number;
  minOrder: number;
  maxDiscount: number;
  prepaidOnly: boolean;
};

export type Totals = {
  subtotal: number;
  mrpTotal: number;
  couponDiscount: number;
  couponCode: string | null;
  couponMessage: string | null;
  prepaidDiscount: number;
  shippingFee: number;
  codFee: number;
  total: number;
  codAllowed: boolean;
  codBlockedReason: string | null;
  /** How much the customer saves by paying online instead of COD. */
  onlineSaving: number;
};

type Commerce = Pick<
  CommerceSettings,
  | "codEnabled"
  | "codFee"
  | "codMaxOrder"
  | "shippingFee"
  | "freeShippingMin"
  | "freeShippingPrepaid"
  | "prepaidDiscountPercent"
  | "prepaidDiscountMax"
>;

function couponDiscountFor(subtotal: number, coupon: CouponRule | null, method: PaymentMethod) {
  if (!coupon) return { amount: 0, message: null as string | null, applied: false };
  if (coupon.prepaidOnly && method === "cod")
    return { amount: 0, message: `${coupon.code} is valid only on online payment`, applied: false };
  if (subtotal < coupon.minOrder)
    return { amount: 0, message: `${coupon.code} needs a minimum order of ₹${coupon.minOrder / 100}`, applied: false };
  let amount = coupon.type === "percent" ? Math.round((subtotal * coupon.value) / 100) : coupon.value;
  if (coupon.maxDiscount > 0) amount = Math.min(amount, coupon.maxDiscount);
  amount = Math.min(amount, subtotal);
  return { amount, message: null, applied: true };
}

function totalsFor(lines: PricedLine[], c: Commerce, coupon: CouponRule | null, method: PaymentMethod) {
  const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0);
  const mrpTotal = lines.reduce((s, l) => s + Math.max(l.mrp, l.unitPrice) * l.quantity, 0);
  const cd = couponDiscountFor(subtotal, coupon, method);
  const afterCoupon = subtotal - cd.amount;

  let prepaidDiscount = 0;
  if (method === "online" && c.prepaidDiscountPercent > 0) {
    prepaidDiscount = Math.round((afterCoupon * c.prepaidDiscountPercent) / 100);
    if (c.prepaidDiscountMax > 0) prepaidDiscount = Math.min(prepaidDiscount, c.prepaidDiscountMax);
  }

  const freeByValue = c.freeShippingMin > 0 && subtotal >= c.freeShippingMin;
  const freeByPrepaid = method === "online" && c.freeShippingPrepaid;
  const shippingFee = subtotal === 0 || freeByValue || freeByPrepaid ? 0 : c.shippingFee;
  const codFee = method === "cod" && subtotal > 0 ? c.codFee : 0;
  const total = Math.max(0, afterCoupon - prepaidDiscount + shippingFee + codFee);
  return { subtotal, mrpTotal, cd, prepaidDiscount, shippingFee, codFee, total };
}

export function computeTotals(
  lines: PricedLine[],
  commerce: Commerce,
  coupon: CouponRule | null,
  method: PaymentMethod,
): Totals {
  const t = totalsFor(lines, commerce, coupon, method);
  const online = totalsFor(lines, commerce, coupon, "online");
  const cod = totalsFor(lines, commerce, coupon, "cod");

  let codBlockedReason: string | null = null;
  if (!commerce.codEnabled) codBlockedReason = "Cash on delivery is currently unavailable";
  else if (commerce.codMaxOrder > 0 && cod.total > commerce.codMaxOrder)
    codBlockedReason = `Cash on delivery is available on orders up to ₹${commerce.codMaxOrder / 100}`;

  return {
    subtotal: t.subtotal,
    mrpTotal: t.mrpTotal,
    couponDiscount: t.cd.amount,
    couponCode: t.cd.applied && coupon ? coupon.code : null,
    couponMessage: t.cd.message,
    prepaidDiscount: t.prepaidDiscount,
    shippingFee: t.shippingFee,
    codFee: t.codFee,
    total: t.total,
    codAllowed: codBlockedReason == null,
    codBlockedReason,
    onlineSaving: Math.max(0, cod.total - online.total),
  };
}
