/**
 * Default values for every editable setting. Admin edits are stored in the
 * `settings` table and merged over these defaults, so a new field added here
 * appears automatically without a database migration.
 */
import type { FaqItem } from "@/db/schema";

export type StoreSettings = {
  name: string;
  legalName: string;
  tagline: string;
  phone: string; // 10 digits
  whatsapp: string; // 10 digits
  email: string;
  supportHours: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  gstin: string;
  fssai: string;
  udyam: string;
  instagram: string;
  facebook: string;
};

export type CommerceSettings = {
  codEnabled: boolean;
  codFee: number; // paise
  codMaxOrder: number; // paise, 0 = no limit
  shippingFee: number; // paise, charged when free shipping does not apply
  freeShippingMin: number; // paise, 0 = never by order value
  freeShippingPrepaid: boolean; // prepaid orders always ship free
  prepaidDiscountPercent: number; // e.g. 5 = 5% off for paying online
  prepaidDiscountMax: number; // paise cap, 0 = no cap
  invoicePrefix: string;
  orderPrefix: string;
  codConfirmCallAfterHours: number; // show "needs a call" after this many hours
  maxCallAttempts: number;
  dispatchText: string;
  deliveryText: string;
};

export type IconName =
  | "leaf"
  | "flask"
  | "truck"
  | "headset"
  | "shield"
  | "sun"
  | "moon"
  | "spoon"
  | "glass"
  | "pouch"
  | "heart"
  | "star";

export type HomeSettings = {
  announcements: string[];
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    ctaLabel: string;
    image: string;
    imageAlt: string;
  };
  featuredSlug: string;
  trustBadges: { icon: IconName; title: string; text: string }[];
  ritual: { eyebrow: string; title: string; text: string; image: string };
  why: { title: string; text: string }[];
  story: { eyebrow: string; title: string; text: string; quote: string; image: string };
  gut: { eyebrow: string; title: string; text: string; image: string; points: string[] };
};

export type FaqGroup = { group: string; items: FaqItem[] };

export type Certificate = { title: string; number: string; file: string };

export type AnalyticsSettings = { ga4Id: string; metaPixelId: string };

export type SettingsMap = {
  store: StoreSettings;
  commerce: CommerceSettings;
  home: HomeSettings;
  faq: FaqGroup[];
  certificates: Certificate[];
  analytics: AnalyticsSettings;
};

export type SettingsKey = keyof SettingsMap;

export const SETTINGS_DEFAULTS: SettingsMap = {
  store: {
    name: "Vedyana",
    legalName: "Vedyana Herbal",
    tagline: "Pure herbs, better living",
    phone: "8140978417",
    whatsapp: "8140978417",
    email: "support.vedyana@gmail.com",
    supportHours: "Mon–Sat, 10am – 7pm",
    address: "C-53, Sumeru City Mall, Sudama Chowk, Opp. Krishna Township, Mota Varachha",
    city: "Surat",
    state: "Gujarat",
    pincode: "394101",
    gstin: "24AIBPN6779L2ZO",
    fssai: "10726997000504",
    udyam: "UDYAM-GJ-22-0619679",
    instagram: "https://www.instagram.com/vedyana_herbal/",
    facebook: "https://www.facebook.com/profile.php?id=61589934055605",
  },
  commerce: {
    codEnabled: true,
    codFee: 0,
    codMaxOrder: 300000,
    shippingFee: 4900,
    freeShippingMin: 0,
    freeShippingPrepaid: true,
    prepaidDiscountPercent: 0,
    prepaidDiscountMax: 0,
    invoicePrefix: "VED",
    orderPrefix: "VD",
    codConfirmCallAfterHours: 2,
    maxCallAttempts: 3,
    dispatchText: "Dispatched in 24–48 hours",
    deliveryText: "Delivered in 4–7 days across India",
  },
  home: {
    announcements: [
      "Free shipping on all prepaid orders",
      "Cash on delivery available across India",
      "100% natural · No added colours or preservatives",
    ],
    hero: {
      eyebrow: "Pure herbs · Better living",
      title: "Wake up light, the Ayurvedic way",
      subtitle:
        "Suprabhat Churna is a gentle night-time blend of Haritaki, Amla and kitchen spices for regular, comfortable mornings.",
      ctaLabel: "Shop Suprabhat Churna",
      image: "/images/suprabhat-front.jpg",
      imageAlt: "Vedyana Suprabhat Churna pouch",
    },
    featuredSlug: "vedyana-suprabhat-churna",
    trustBadges: [
      { icon: "leaf", title: "100% herbal", text: "No artificial additives" },
      { icon: "flask", title: "Pharmacy-led", text: "Batch quality checked" },
      { icon: "shield", title: "FSSAI & ISO", text: "Licensed & certified" },
      { icon: "truck", title: "Pan-India delivery", text: "COD available" },
    ],
    ritual: {
      eyebrow: "The nightly ritual",
      title: "One spoon tonight. A lighter morning tomorrow.",
      text: "Mix one spoon in a glass of lukewarm water before bed. That's it — the herbs work gently overnight.",
      image: "/images/suprabhat-directions.jpg",
    },
    why: [
      { title: "Classical recipe", text: "Inspired by time-tested Ayurvedic churna formulations." },
      { title: "Carefully sourced herbs", text: "Cleaned, hand-sorted, sun-dried and packed with care." },
      { title: "Nothing artificial", text: "No added colours, flavours or preservatives. Ever." },
      { title: "Gentle & non habit-forming", text: "Made for everyday use as part of your routine." },
    ],
    story: {
      eyebrow: "Our story",
      title: "Started by a pharmacist who wanted cleaner herbs",
      text: "Why is it so hard to find truly clean, authentic herbs? With a background in pharmacy, our founder knew how much purity and correct sourcing matter. Vedyana brings the wisdom of Ayurveda together with the discipline of modern pharmacy — every batch handled with attention, because it becomes part of someone's daily health.",
      quote: "प्रकृतिः सर्वोत्तम वैद्यः — Nature is the greatest healer",
      image: "/images/suprabhat-ingredients.jpg",
    },
    gut: {
      eyebrow: "Why gut health matters",
      title: "A happy gut is the root of everyday wellness",
      text: "Ayurveda places digestion (Agni) at the centre of good health. Fibre-rich herbs and warming spices support your natural rhythm, so you feel lighter and more energetic through the day.",
      image: "/images/gut-health.jpg",
      points: ["Supports regular bowel movement", "Haritaki & Amla — two classic fruits of Ayurveda", "Chicory root — a natural source of fibre"],
    },
  },
  faq: [
    {
      group: "Orders & shipping",
      items: [
        { q: "How long does delivery take?", a: "Orders are dispatched within 24–48 hours and usually delivered in 4–7 days across India. You'll get the tracking link on WhatsApp as soon as it ships." },
        { q: "Is cash on delivery available?", a: "Yes. For COD orders we confirm your address on WhatsApp or by a quick call before dispatch." },
        { q: "Is shipping free?", a: "Shipping is free on all prepaid (UPI / card) orders. A small fee applies to cash on delivery." },
        { q: "How can I track my order?", a: "Use the Track Order page with your order number and phone number, or tap the tracking link we send on WhatsApp." },
      ],
    },
    {
      group: "Product & usage",
      items: [
        { q: "Is it safe for daily use?", a: "Our products are made only from herbal ingredients. Follow the dosage on the pack, and consult a doctor if you are pregnant, nursing or on medication." },
        { q: "How soon will I notice a difference?", a: "Many customers feel a difference within a few days of regular use. Results vary from person to person." },
        { q: "Does it contain preservatives?", a: "No. There are no added colours, flavours or preservatives." },
      ],
    },
    {
      group: "Returns & refunds",
      items: [
        { q: "Can I return the product?", a: "As herbal products are consumable, opened products cannot be returned. If you receive a damaged, leaking or wrong item, contact us within 24 hours of delivery with an unboxing video and we'll make it right." },
        { q: "Can I cancel my order?", a: "Yes, you can cancel any time before dispatch — just message us on WhatsApp with your order number." },
      ],
    },
  ],
  certificates: [
    { title: "FSSAI Licence", number: "10726997000504", file: "" },
    { title: "GST Registration", number: "24AIBPN6779L2ZO", file: "" },
    { title: "Udyam Registration", number: "UDYAM-GJ-22-0619679", file: "" },
    { title: "ISO 9001 Certification", number: "", file: "" },
  ],
  analytics: { ga4Id: "", metaPixelId: "" },
};
