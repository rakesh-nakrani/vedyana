import "server-only";

/**
 * Minimal Shiprocket API client: push an order and assign an AWB (courier).
 * Docs: https://apidocs.shiprocket.in
 * Enabled only when SHIPROCKET_EMAIL and SHIPROCKET_PASSWORD are set.
 */
const API = "https://apiv2.shiprocket.in/v1/external";

export const shiprocketConfigured = () =>
  !!(process.env.SHIPROCKET_EMAIL && process.env.SHIPROCKET_PASSWORD);

const g = globalThis as unknown as { __srToken?: { token: string; exp: number } };

async function token() {
  if (g.__srToken && g.__srToken.exp > Date.now()) return g.__srToken.token;
  const res = await fetch(`${API}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: process.env.SHIPROCKET_EMAIL, password: process.env.SHIPROCKET_PASSWORD }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Shiprocket login failed (${res.status})`);
  const data = (await res.json()) as { token: string };
  g.__srToken = { token: data.token, exp: Date.now() + 8 * 24 * 3600 * 1000 };
  return data.token;
}

async function call<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${await token()}` },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Shiprocket ${path} failed (${res.status}): ${text.slice(0, 300)}`);
  return JSON.parse(text) as T;
}

export type ShiprocketOrderInput = {
  orderNumber: string;
  createdAt: Date;
  name: string;
  phone: string;
  email: string;
  address: { line1: string; line2: string; landmark: string; city: string; state: string; pincode: string };
  paymentMethod: "cod" | "online";
  items: { name: string; sku: string; units: number; sellingPrice: number; hsn: string; taxRate: number }[];
  subTotal: number; // rupees
  discount: number; // rupees
  shippingCharges: number; // rupees
  codCharges: number; // rupees
  weightKg: number;
};

function fmtDate(d: Date) {
  const ist = new Date(d.getTime() + 330 * 60 * 1000);
  return ist.toISOString().slice(0, 16).replace("T", " ");
}

export async function createShiprocketOrder(o: ShiprocketOrderInput) {
  const [firstName, ...rest] = o.name.trim().split(/\s+/);
  const data = await call<{ order_id: number; shipment_id: number; status: string; awb_code?: string }>(
    "/orders/create/adhoc",
    {
      order_id: o.orderNumber,
      order_date: fmtDate(o.createdAt),
      pickup_location: process.env.SHIPROCKET_PICKUP_LOCATION || "Primary",
      billing_customer_name: firstName,
      billing_last_name: rest.join(" "),
      billing_address: o.address.line1,
      billing_address_2: [o.address.line2, o.address.landmark].filter(Boolean).join(", "),
      billing_city: o.address.city,
      billing_pincode: o.address.pincode,
      billing_state: o.address.state,
      billing_country: "India",
      billing_email: o.email,
      billing_phone: o.phone,
      shipping_is_billing: true,
      order_items: o.items.map((i) => ({
        name: i.name,
        sku: i.sku || i.name.slice(0, 40),
        units: i.units,
        selling_price: i.sellingPrice,
        hsn: i.hsn,
        tax: i.taxRate,
      })),
      payment_method: o.paymentMethod === "cod" ? "COD" : "Prepaid",
      shipping_charges: o.shippingCharges,
      transaction_charges: o.codCharges,
      total_discount: o.discount,
      sub_total: o.subTotal,
      length: Number(process.env.SHIPROCKET_PKG_LENGTH || 18),
      breadth: Number(process.env.SHIPROCKET_PKG_BREADTH || 12),
      height: Number(process.env.SHIPROCKET_PKG_HEIGHT || 4),
      weight: Math.max(0.1, Math.round(o.weightKg * 100) / 100),
    },
  );
  return { orderId: String(data.order_id), shipmentId: String(data.shipment_id), awb: data.awb_code || null };
}

/** Asks Shiprocket to pick the recommended courier and generate the AWB. */
export async function assignAwb(shipmentId: string) {
  const data = await call<{
    awb_assign_status: number;
    response?: { data?: { awb_code?: string; courier_name?: string } };
    message?: string;
  }>("/courier/assign/awb", { shipment_id: shipmentId });
  const awb = data.response?.data?.awb_code;
  if (!awb) throw new Error(data.message || "Shiprocket did not return an AWB. Assign the courier in Shiprocket and paste the AWB here.");
  return { awb, courier: data.response?.data?.courier_name || "Shiprocket" };
}

export const shiprocketTrackingUrl = (awb: string) => `https://shiprocket.co/tracking/${encodeURIComponent(awb)}`;
