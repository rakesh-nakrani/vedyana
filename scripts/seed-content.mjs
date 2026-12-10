/**
 * Starting content for a fresh database. Everything here can be edited later
 * from the admin panel. Prices are in paise (₹299 = 29900).
 */

export const product = {
  slug: "vedyana-suprabhat-churna",
  name: "Suprabhat Churna",
  subtitle: "Traditional Ayurvedic night-time churna for a lighter morning",
  category: "Ayurvedic Churna",
  shortDescription:
    "Suprabhat (सुप्रभात) means “a good morning”. A traditional blend of castor-roasted Haritaki, Amla and Chicory root with kitchen spices — taken at bedtime for a lighter, more comfortable start to your day.",
  description: `Suprabhat (सुप्रभात) means **“a good morning”**. This traditional Ayurvedic churna brings together castor-roasted Haritaki, Amla and Chicory root with familiar kitchen spices — Saunf, Jeera, Ajwain, Sunth and Black Pepper.

Take it at bedtime with lukewarm water as part of your evening routine, for a lighter start to the morning.

- **Haritaki & Amla** – two classic fruits of Ayurveda, used together for centuries
- **Black Pepper, Ajwain & Dried Ginger (Sunth)** – warming kitchen spices
- **Saunf & Jeera** – familiar after-meal spices with a cooling note
- **Chicory root** – a natural source of fibre
- **Castor oil & Black salt** – traditional ingredients of Ayurvedic churnas`,
  highlights: ["Supports regular bowel movement", "Digestive wellness", "Gentle & non habit-forming", "No added preservatives"],
  ingredients:
    "Haritaki (Terminalia chebula), Amla (Emblica officinalis), Chicory Root (Cichorium intybus), Jeera (Cuminum cyminum), Ajwain (Trachyspermum ammi), Saunf (Foeniculum vulgare), Sunth (Zingiber officinale), Castor Oil (Ricinus communis), Black Pepper (Piper nigrum), Black Salt.",
  specs: [
    { label: "Form", value: "Churna (powder)" },
    { label: "Also known as", value: "Suprabhat Churan, सुप्रभात चूर्ण" },
    { label: "Net quantity", value: "50 g / 100 g / 200 g" },
    { label: "Shelf life", value: "12 months from packing" },
    { label: "Pack", value: "Resealable zip-lock pouch" },
    { label: "Country of origin", value: "India" },
    { label: "Packed by", value: "Vedyana Herbal, Surat, Gujarat" },
  ],
  howToUse: [
    { title: "Measure", text: "Take 1 tablespoon of Suprabhat Churna." },
    { title: "Mix", text: "Stir it well into a glass of lukewarm water." },
    { title: "Sip at bedtime", text: "Drink it at night, before going to bed." },
  ],
  precautions:
    "Do not exceed the recommended amount. Not recommended during pregnancy. If you are nursing or taking any medicine, check with your doctor before use. This product is not a substitute for a varied, balanced diet. Store in a cool, dry place and keep the pouch sealed.",
  faqs: [
    { q: "What are the ingredients?", a: "Haritaki, Amla, Chicory root, Jeera, Ajwain, Saunf, Sunth (dried ginger), Castor oil, Black pepper and Black salt." },
    { q: "When should I take it?", a: "At night, before bedtime — mix one tablespoon in a glass of lukewarm water." },
    { q: "Can I take it every day?", a: "It is made from herbs and kitchen spices for regular use. Follow the dosage on the pack and consult a doctor if you have any medical condition." },
    { q: "When will I notice a difference?", a: "Many people notice a difference within a few days of regular use. Results vary from person to person." },
    { q: "Does it contain preservatives?", a: "No. There are no added colours, flavours or preservatives." },
    { q: "How is it packed and stored?", a: "In a resealable zip-lock pouch. Keep it closed in a cool, dry place away from sunlight." },
  ],
  hsnCode: "",
  gstRate: "5.00",
  seoTitle: "Suprabhat Churna – Ayurvedic Night-Time Churna for Regular Mornings | Vedyana",
  seoDescription:
    "Vedyana Suprabhat Churna: a traditional Ayurvedic blend of Haritaki, Amla, Chicory root and kitchen spices. 100% herbal, no preservatives. Free shipping on prepaid orders, COD available.",
};

export const variants = [
  { label: "50 g", sku: "VED-SUP-50", price: 29900, mrp: 29900, stock: 500, weightGrams: 80, badge: "", isDefault: false, sort: 1 },
  { label: "100 g", sku: "VED-SUP-100", price: 49900, mrp: 49900, stock: 500, weightGrams: 140, badge: "Most popular", isDefault: true, sort: 2 },
  { label: "200 g", sku: "VED-SUP-200", price: 69900, mrp: 69900, stock: 500, weightGrams: 260, badge: "Best value", isDefault: false, sort: 3 },
];

export const images = [
  { url: "/images/suprabhat-front.jpg", alt: "Vedyana Suprabhat Churna pouch, front" },
  { url: "/images/suprabhat-ingredients.jpg", alt: "Herbs and spices in Suprabhat Churna" },
  { url: "/images/suprabhat-3-step.jpg", alt: "How Suprabhat Churna works in 3 steps" },
  { url: "/images/suprabhat-directions.jpg", alt: "Directions for use" },
  { url: "/images/suprabhat-badges.jpg", alt: "100% natural, non habit-forming, zero artificial additives" },
  { url: "/images/suprabhat-morning.jpg", alt: "Embrace the morning, feel light every day" },
  { url: "/images/suprabhat-back.jpg", alt: "Back of the pack with ingredients and usage" },
];

export const pages = [
  {
    slug: "about-us",
    kind: "page",
    title: "About Vedyana",
    seoDescription: "Vedyana brings authentic Ayurvedic herbs, cleaned, sorted and hygienically packed with pharmacy-grade care. Founded by a pharmacy graduate in Surat, Gujarat.",
    body: `## We didn't start as a brand. We started with a question.

Why is it so hard to find truly clean and authentic herbs? With a background in pharmacy, our founder knew how much purity and correct sourcing matter — yet herbs in the market were often poorly cleaned, mixed with impurities or handled without care.

So instead of compromising, we built something better: a place where you can trust what you consume, bringing together the wisdom of Ayurveda and the discipline of modern pharmacy.

> प्रकृतिः सर्वोत्तम वैद्यः — *Nature is the greatest healer*

This is not mass production. This is mindful preparation — every batch handled with attention, because it will become part of someone's daily health.

## What we stand for

- **Pharmacy-led** — Ayurvedic wisdom, checked with the discipline of modern pharmacy.
- **Genuine ingredients** — authentic herbs with nothing hidden and no artificial additives.
- **Hygienically packed** — sealed with care so purity stays intact until it reaches you.

## From farm to your home

1. **Sourcing** — raw herbs selected carefully at source
2. **Cleaning** — dust and debris removed
3. **Sorting** — insects and foreign matter removed by hand and machine
4. **Drying** — moisture controlled to prevent mould
5. **Packing** — hygienically sealed for freshness`,
  },
  {
    slug: "contact",
    kind: "page",
    title: "Contact us",
    seoDescription: "Get in touch with Vedyana on WhatsApp, phone or email. We're happy to help with orders and product questions.",
    body: "Questions about an order or a product? The fastest way to reach us is WhatsApp — our team usually replies within a few hours during working hours.",
  },
  {
    slug: "shipping-policy",
    kind: "policy",
    title: "Shipping Policy",
    seoDescription: "Vedyana shipping policy: dispatch timelines, delivery across India, order confirmation and tracking.",
    body: `We aim to deliver your order safely and as quickly as possible. We currently ship **within India only**.

## Order processing
- Orders are dispatched within **24–48 hours** (1–2 business days) of confirmation.
- **Cash on Delivery orders** are confirmed with you on WhatsApp or by a short phone call before dispatch, to make sure the address is correct.
- Online (prepaid) orders are confirmed automatically once payment succeeds.

## Delivery time
- Most orders are delivered within **4–7 days** of dispatch, depending on your location.
- Remote areas may take a little longer.

## Shipping charges
- **Free shipping on all prepaid orders** (UPI, cards, net banking, wallets).
- A small shipping fee applies to Cash on Delivery orders and is shown at checkout.

## Tracking
As soon as your order ships, we send you the tracking link on WhatsApp. You can also track it any time on the [Track Order](/track) page using your order number and phone number.

## Incorrect address
Please make sure your address and phone number are correct. We are not responsible for delays or non-delivery caused by an incorrect address. If you notice a mistake, message us on WhatsApp before your order ships.

## Questions?
Write to us on WhatsApp or email and we'll be happy to help.`,
  },
  {
    slug: "refund-policy",
    kind: "policy",
    title: "Return & Refund Policy",
    seoDescription: "Vedyana return and refund policy for herbal and Ayurvedic products.",
    body: `At Vedyana Herbal we take care to deliver high-quality herbal products. Because these are consumable products, we follow a strict return policy to protect safety, hygiene and authenticity.

## 1. Non-returnable products
Herbal and Ayurvedic products are non-returnable and non-exchangeable once delivered. We cannot accept returns for:
- Change of mind
- Taste, smell or texture preferences
- Incorrect usage or storage
- Opened or used products

## 2. Damaged, defective or wrong products
If you receive a damaged product, a leaking package, a defective item or a wrong item, **contact us within 24 hours of delivery**. Return requests for such cases are accepted within 7 days of delivery.

## 3. Proof required
To process a claim, please share:
- A clear unboxing video (started before opening the package)
- Photos of the product, the shipping label and the packaging
- Photos or a video clearly showing the issue

Claims without proper unboxing proof may not be eligible.

## 4. Return process
Once your request is approved we'll share return instructions. The product must be returned in its original packaging and will be inspected on arrival.

## 5. Refunds
Approved refunds are processed to the original payment method within **5–10 business days** after inspection. For Cash on Delivery orders we refund by UPI or bank transfer. Shipping charges are non-refundable unless the error was ours.

## 6. Cancellations
You can cancel your order any time **before it is dispatched** — message us on WhatsApp with your order number. Prepaid cancellations are refunded in full.`,
  },
  {
    slug: "privacy-policy",
    kind: "policy",
    title: "Privacy Policy",
    seoDescription: "How Vedyana collects, uses and protects your personal data.",
    body: `This policy explains how Vedyana Herbal ("we", "us") collects and uses your personal data when you visit vedyana.com or place an order, in line with the Digital Personal Data Protection Act, 2023.

## What we collect
- **Order details:** your name, mobile number, delivery address and the products you order.
- **Payment details:** payments are processed securely by Razorpay. We never see or store your card or UPI PIN details.
- **Reviews:** the name, rating, text, photos and videos you choose to submit.
- **Usage data:** basic analytics such as pages visited and device type, to improve the website.

## Why we use it
- To process, confirm, ship and support your orders
- To send order updates on WhatsApp/SMS (confirmation, shipping, delivery)
- To send offers on WhatsApp **only if you opted in** — you can opt out any time by replying STOP
- To meet legal, tax and accounting obligations

## Who we share it with
Only with service providers needed to fulfil your order — payment gateway (Razorpay), courier and logistics partners (e.g. Shiprocket and its couriers), and our WhatsApp messaging provider. We do not sell your data.

## How long we keep it
Order and invoice records are kept as long as required by tax laws. You may ask us to delete other personal data at any time.

## Your rights
You can ask to access, correct or delete your personal data, or withdraw consent for marketing messages, by contacting us on WhatsApp or email. We'll respond within a reasonable time.

## Contact
Vedyana Herbal, Surat, Gujarat — see our [Contact page](/pages/contact).`,
  },
  {
    slug: "terms-of-service",
    kind: "policy",
    title: "Terms & Conditions",
    seoDescription: "Terms and conditions for using vedyana.com and buying Vedyana products.",
    body: `By using vedyana.com and placing an order you agree to these terms.

## Products
Our products are herbal food/wellness products. Product images are for illustration; packaging may vary slightly. Please read the label and directions before use.

## Pricing & payment
All prices are in Indian Rupees and include applicable taxes. We may change prices without notice; the price at the time of your order applies. Online payments are processed by Razorpay. Cash on Delivery is available on eligible orders.

## Orders
We may cancel an order if a product is unavailable, the price was listed incorrectly, the address is unserviceable or we cannot confirm a Cash on Delivery order. Prepaid amounts for such orders are refunded in full.

## Shipping, returns and refunds
See our [Shipping Policy](/policies/shipping-policy) and [Return & Refund Policy](/policies/refund-policy).

## Reviews
Reviews you submit may be displayed on our website after moderation. Please do not upload content that is false, offensive or belongs to someone else.

## Health information
Information on this website is for general awareness and is not medical advice. See our [Disclaimer](/policies/legal-notice).

## Governing law
These terms are governed by the laws of India, with courts at Surat, Gujarat having jurisdiction.`,
  },
  {
    slug: "legal-notice",
    kind: "policy",
    title: "Disclaimer",
    seoDescription: "Health and product disclaimer for Vedyana products.",
    body: `The information on this website is for general information and awareness only. It is **not medical advice** and is not intended to diagnose, treat, cure or prevent any disease.

Our products are not a substitute for a varied, balanced diet and a healthy lifestyle. Individual results vary.

Please consult a doctor or a qualified Ayurvedic practitioner before use if you are pregnant, nursing, taking medication, or have a medical condition. Do not exceed the recommended amount.

Customer reviews reflect personal experiences and are not a guarantee of results.`,
  },
];
