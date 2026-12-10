/**
 * Database schema (MySQL / MariaDB).
 *
 * Money is stored in paise (₹1 = 100 paise) as whole numbers, so there are
 * never rounding errors. Use formatINR() from src/lib/money.ts to display it.
 */
import {
  mysqlTable,
  int,
  varchar,
  text,
  mediumtext,
  boolean,
  datetime,
  decimal,
  customType,
  index,
  primaryKey,
} from "drizzle-orm/mysql-core";
import { sql } from "drizzle-orm";

/**
 * JSON column that works on MySQL and on MariaDB (including XAMPP's 10.4).
 * MariaDB stores JSON as text, so the driver can return a string: parse it here.
 */
const json = <T>(name: string) =>
  customType<{ data: T; driverData: string }>({
    dataType: () => "json",
    toDriver: (value) => JSON.stringify(value),
    fromDriver: (value) => {
      let v: unknown = value;
      // also repairs values that were accidentally stored double-encoded
      for (let i = 0; i < 2 && typeof v === "string"; i++) {
        try {
          v = JSON.parse(v);
        } catch {
          break;
        }
      }
      return v as T;
    },
  })(name);

const createdAt = () =>
  datetime("created_at", { mode: "date" }).notNull().default(sql`CURRENT_TIMESTAMP`);
const updatedAt = () =>
  datetime("updated_at", { mode: "date" }).notNull().default(sql`CURRENT_TIMESTAMP`);

/* ----------------------------------------------------------------------------
 * Catalog
 * ------------------------------------------------------------------------- */

export type KeyValue = { label: string; value: string };
export type FaqItem = { q: string; a: string };
export type StepItem = { title: string; text: string };

export const products = mysqlTable("products", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 160 }).notNull().unique(),
  name: varchar("name", { length: 200 }).notNull(),
  subtitle: varchar("subtitle", { length: 255 }).notNull().default(""),
  category: varchar("category", { length: 120 }).notNull().default(""),
  shortDescription: text("short_description").notNull(),
  description: mediumtext("description").notNull(),
  highlights: json<string[]>("highlights").notNull(),
  ingredients: mediumtext("ingredients").notNull(),
  specs: json<KeyValue[]>("specs").notNull(),
  howToUse: json<StepItem[]>("how_to_use").notNull(),
  precautions: text("precautions").notNull(),
  faqs: json<FaqItem[]>("faqs").notNull(),
  hsnCode: varchar("hsn_code", { length: 20 }).notNull().default(""),
  gstRate: decimal("gst_rate", { precision: 5, scale: 2 }).notNull().default("5.00"),
  seoTitle: varchar("seo_title", { length: 255 }).notNull().default(""),
  seoDescription: varchar("seo_description", { length: 400 }).notNull().default(""),
  isActive: boolean("is_active").notNull().default(true),
  sort: int("sort").notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const productImages = mysqlTable(
  "product_images",
  {
    id: int("id").autoincrement().primaryKey(),
    productId: int("product_id").notNull(),
    url: varchar("url", { length: 500 }).notNull(),
    alt: varchar("alt", { length: 255 }).notNull().default(""),
    sort: int("sort").notNull().default(0),
  },
  (t) => [index("product_images_product_idx").on(t.productId)],
);

export const variants = mysqlTable(
  "variants",
  {
    id: int("id").autoincrement().primaryKey(),
    productId: int("product_id").notNull(),
    label: varchar("label", { length: 80 }).notNull(),
    sku: varchar("sku", { length: 80 }).notNull().default(""),
    price: int("price").notNull(), // paise
    mrp: int("mrp").notNull(), // paise
    stock: int("stock").notNull().default(0),
    weightGrams: int("weight_grams").notNull().default(0),
    badge: varchar("badge", { length: 40 }).notNull().default(""),
    isDefault: boolean("is_default").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    sort: int("sort").notNull().default(0),
  },
  (t) => [index("variants_product_idx").on(t.productId)],
);

/* ----------------------------------------------------------------------------
 * Customers & orders. The phone number is the single customer identity.
 * ------------------------------------------------------------------------- */

export type Address = {
  name: string;
  line1: string;
  line2: string;
  landmark: string;
  city: string;
  state: string;
  pincode: string;
};

export const customers = mysqlTable("customers", {
  id: int("id").autoincrement().primaryKey(),
  phone: varchar("phone", { length: 15 }).notNull().unique(),
  name: varchar("name", { length: 120 }).notNull().default(""),
  lastAddress: json<Address | null>("last_address"),
  whatsappOptIn: boolean("whatsapp_opt_in").notNull().default(true),
  ordersCount: int("orders_count").notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const ORDER_STATUSES = [
  "pending_payment", // online order created, payment not finished yet
  "awaiting_confirmation", // COD order waiting for customer/team confirmation
  "confirmed", // ready to pack
  "packed",
  "shipped",
  "delivered",
  "cancelled",
  "rto", // returned to origin (courier could not deliver)
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const orders = mysqlTable(
  "orders",
  {
    id: int("id").autoincrement().primaryKey(),
    orderNumber: varchar("order_number", { length: 20 }).notNull().unique(),
    accessToken: varchar("access_token", { length: 64 }).notNull(),
    customerId: int("customer_id").notNull(),
    phone: varchar("phone", { length: 15 }).notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    address: json<Address>("address").notNull(),
    state: varchar("state", { length: 60 }).notNull(),
    pincode: varchar("pincode", { length: 6 }).notNull(),
    paymentMethod: varchar("payment_method", { length: 10 }).$type<"cod" | "online">().notNull(),
    paymentStatus: varchar("payment_status", { length: 12 })
      .$type<"pending" | "paid" | "failed" | "refunded">()
      .notNull()
      .default("pending"),
    status: varchar("status", { length: 30 }).$type<OrderStatus>().notNull(),
    subtotal: int("subtotal").notNull(),
    discount: int("discount").notNull().default(0),
    couponCode: varchar("coupon_code", { length: 40 }),
    prepaidDiscount: int("prepaid_discount").notNull().default(0),
    shippingFee: int("shipping_fee").notNull().default(0),
    codFee: int("cod_fee").notNull().default(0),
    total: int("total").notNull(),
    razorpayOrderId: varchar("razorpay_order_id", { length: 60 }),
    razorpayPaymentId: varchar("razorpay_payment_id", { length: 60 }),
    invoiceNumber: varchar("invoice_number", { length: 40 }),
    invoiceDate: datetime("invoice_date", { mode: "date" }),
    courier: varchar("courier", { length: 80 }),
    awb: varchar("awb", { length: 60 }),
    trackingUrl: varchar("tracking_url", { length: 500 }),
    shiprocketOrderId: varchar("shiprocket_order_id", { length: 40 }),
    shiprocketShipmentId: varchar("shiprocket_shipment_id", { length: 40 }),
    callAttempts: int("call_attempts").notNull().default(0),
    customerNote: varchar("customer_note", { length: 500 }).notNull().default(""),
    internalNote: text("internal_note"),
    source: json<Record<string, string> | null>("source"),
    confirmedAt: datetime("confirmed_at", { mode: "date" }),
    shippedAt: datetime("shipped_at", { mode: "date" }),
    deliveredAt: datetime("delivered_at", { mode: "date" }),
    cancelledAt: datetime("cancelled_at", { mode: "date" }),
    cancelReason: varchar("cancel_reason", { length: 255 }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("orders_status_idx").on(t.status),
    index("orders_phone_idx").on(t.phone),
    index("orders_created_idx").on(t.createdAt),
    index("orders_rzp_idx").on(t.razorpayOrderId),
  ],
);

export const orderItems = mysqlTable(
  "order_items",
  {
    id: int("id").autoincrement().primaryKey(),
    orderId: int("order_id").notNull(),
    productId: int("product_id").notNull(),
    variantId: int("variant_id").notNull(),
    productName: varchar("product_name", { length: 200 }).notNull(),
    variantLabel: varchar("variant_label", { length: 80 }).notNull(),
    sku: varchar("sku", { length: 80 }).notNull().default(""),
    hsnCode: varchar("hsn_code", { length: 20 }).notNull().default(""),
    gstRate: decimal("gst_rate", { precision: 5, scale: 2 }).notNull().default("0.00"),
    unitPrice: int("unit_price").notNull(),
    mrp: int("mrp").notNull(),
    quantity: int("quantity").notNull(),
    lineTotal: int("line_total").notNull(),
    weightGrams: int("weight_grams").notNull().default(0),
  },
  (t) => [index("order_items_order_idx").on(t.orderId)],
);

/** Timeline of everything that happened to an order (calls, status changes, messages). */
export const orderEvents = mysqlTable(
  "order_events",
  {
    id: int("id").autoincrement().primaryKey(),
    orderId: int("order_id").notNull(),
    type: varchar("type", { length: 40 }).notNull(),
    message: varchar("message", { length: 1000 }).notNull(),
    actor: varchar("actor", { length: 120 }).notNull().default("system"),
    createdAt: createdAt(),
  },
  (t) => [index("order_events_order_idx").on(t.orderId)],
);

export const coupons = mysqlTable("coupons", {
  id: int("id").autoincrement().primaryKey(),
  code: varchar("code", { length: 40 }).notNull().unique(),
  description: varchar("description", { length: 255 }).notNull().default(""),
  type: varchar("type", { length: 10 }).$type<"percent" | "flat">().notNull(),
  value: int("value").notNull(), // percent (e.g. 10) or paise for flat
  minOrder: int("min_order").notNull().default(0), // paise
  maxDiscount: int("max_discount").notNull().default(0), // paise, 0 = no cap
  usageLimit: int("usage_limit").notNull().default(0), // 0 = unlimited
  usedCount: int("used_count").notNull().default(0),
  prepaidOnly: boolean("prepaid_only").notNull().default(false),
  startsAt: datetime("starts_at", { mode: "date" }),
  endsAt: datetime("ends_at", { mode: "date" }),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: createdAt(),
});

/* ----------------------------------------------------------------------------
 * Reviews
 * ------------------------------------------------------------------------- */

export const reviews = mysqlTable(
  "reviews",
  {
    id: int("id").autoincrement().primaryKey(),
    productId: int("product_id").notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    phone: varchar("phone", { length: 15 }).notNull().default(""),
    rating: int("rating").notNull(),
    title: varchar("title", { length: 200 }).notNull().default(""),
    body: text("body").notNull(),
    status: varchar("status", { length: 10 })
      .$type<"pending" | "approved" | "rejected">()
      .notNull()
      .default("pending"),
    verifiedBuyer: boolean("verified_buyer").notNull().default(false),
    isFeatured: boolean("is_featured").notNull().default(false),
    createdAt: createdAt(),
    moderatedAt: datetime("moderated_at", { mode: "date" }),
  },
  (t) => [index("reviews_product_status_idx").on(t.productId, t.status)],
);

export const reviewMedia = mysqlTable(
  "review_media",
  {
    id: int("id").autoincrement().primaryKey(),
    reviewId: int("review_id").notNull(),
    url: varchar("url", { length: 500 }).notNull(),
    kind: varchar("kind", { length: 10 }).$type<"image" | "video">().notNull(),
    sort: int("sort").notNull().default(0),
  },
  (t) => [index("review_media_review_idx").on(t.reviewId)],
);

/* ----------------------------------------------------------------------------
 * Content & settings
 * ------------------------------------------------------------------------- */

/** Free-form pages: about, policies, etc. Body is Markdown. */
export const pages = mysqlTable("pages", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  kind: varchar("kind", { length: 10 }).$type<"page" | "policy">().notNull().default("page"),
  title: varchar("title", { length: 200 }).notNull(),
  body: mediumtext("body").notNull(),
  seoDescription: varchar("seo_description", { length: 400 }).notNull().default(""),
  isPublished: boolean("is_published").notNull().default(true),
  updatedAt: updatedAt(),
});

/** Key/value JSON settings: store info, home page content, FAQ, integrations. */
export const settings = mysqlTable("settings", {
  key: varchar("key", { length: 60 }).primaryKey(),
  value: json<unknown>("value").notNull(),
  updatedAt: updatedAt(),
});

/** Atomic counters (invoice numbers per financial year). */
export const counters = mysqlTable("counters", {
  name: varchar("name", { length: 60 }).primaryKey(),
  value: int("value").notNull().default(0),
});

export const adminUsers = mysqlTable("admin_users", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  email: varchar("email", { length: 190 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 100 }).notNull(),
  role: varchar("role", { length: 10 }).$type<"owner" | "staff">().notNull().default("staff"),
  isActive: boolean("is_active").notNull().default(true),
  lastLoginAt: datetime("last_login_at", { mode: "date" }),
  createdAt: createdAt(),
});

export const contactMessages = mysqlTable("contact_messages", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  phone: varchar("phone", { length: 15 }).notNull(),
  message: text("message").notNull(),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: createdAt(),
});

/** Log of every WhatsApp / automation message the store tried to send. */
export const messageLog = mysqlTable(
  "message_log",
  {
    id: int("id").autoincrement().primaryKey(),
    orderId: int("order_id"),
    event: varchar("event", { length: 40 }).notNull(),
    phone: varchar("phone", { length: 15 }).notNull(),
    provider: varchar("provider", { length: 20 }).notNull(),
    status: varchar("status", { length: 10 }).$type<"sent" | "failed" | "skipped">().notNull(),
    detail: text("detail"),
    createdAt: createdAt(),
  },
  (t) => [index("message_log_order_idx").on(t.orderId)],
);

/** Simple fixed-window rate limiting for public forms (reviews, contact, tracking). */
export const rateLimits = mysqlTable(
  "rate_limits",
  {
    bucket: varchar("bucket", { length: 120 }).notNull(),
    windowStart: int("window_start").notNull(),
    hits: int("hits").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.bucket, t.windowStart] })],
);
