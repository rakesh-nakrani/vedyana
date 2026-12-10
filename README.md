# Vedyana store

The custom online store for **Vedyana**, built to replace the Shopify site at vedyana.com.

- **Store:** home, product, cart, a one-page checkout that needs no login (the phone number identifies the customer), order page, order tracking, reviews with photos and videos, About, Certificates, FAQ, Contact and policy pages.
- **Payments:** Razorpay (UPI, cards, netbanking, wallets) and cash on delivery. COD orders are confirmed on WhatsApp or by phone before dispatch.
- **Shipping:** Shiprocket. Orders can be pushed from the admin, AWBs assigned, and the order status updates automatically through a webhook.
- **GST invoices:** numbered per financial year (`VED/2026-27/0001`). CGST+SGST or IGST is chosen automatically; the customer can print or save the invoice as a PDF.
- **WhatsApp automation:** no emails are sent. See [docs/WHATSAPP.md](docs/WHATSAPP.md).
- **Admin** at `/admin`: orders and COD confirmation, products, prices and stock, photos, reviews, coupons, home page, FAQ, certificates, pages and policies, customers (CSV export), messages, settings and team.

Tech: Next.js 16 (App Router, Cache Components), React 19, Tailwind CSS 4, MySQL/MariaDB with Drizzle ORM. Pages are prebuilt and served from cache, so the store opens almost instantly, even on a slow Indian mobile network.

---

## 1. Run it on your Mac (XAMPP)

You need **Node.js 20.12 or newer** (`node -v`; install the LTS version from nodejs.org) and XAMPP with MySQL started.

1. Open Terminal in the project folder and install packages:
   ```bash
   npm install
   ```
2. Create your settings file:
   ```bash
   cp .env.example .env
   ```
   Open `.env` and set:
   - `DATABASE_URL=mysql://root@127.0.0.1:3306/vedyana`. This is XAMPP's default with no password; if your root user has one, use `root:PASSWORD@`.
   - `AUTH_SECRET`: paste the output of `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
   - `ADMIN_EMAIL` and `ADMIN_PASSWORD`: your first admin login.
   - `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`: use your **test** keys locally (Razorpay Dashboard → switch to Test Mode → API Keys).
3. Create the database, tables, starting content and admin account:
   ```bash
   npm run db:setup
   ```
   You can run it again at any time. It only adds what is missing and never overwrites your edits.
4. Start the store:
   ```bash
   npm run dev
   ```
   Open http://localhost:3000 for the store and http://localhost:3000/admin for the admin.

To check the real production speed locally, run `npm run build` and then `npm start`.

## 2. Deploy on Hostinger (Node.js app from Git)

1. **Database:** in hPanel → Databases → MySQL, create a database and a user, and note the name, user, password and host.
2. **App:** in hPanel → Websites → Add website → Node.js app, import this Git repository and branch.
   - Node version: 20 or 22
   - Build command: `npm run build`
   - Start command: `npm run start:hosting` (this runs the database setup, then starts the server)
3. **Environment variables:** add every variable from `.env.example` in the app's settings, with production values:
   - `SITE_URL=https://vedyana.com`
   - `DATABASE_URL=mysql://USER:PASSWORD@HOST:3306/DBNAME`
   - A new `AUTH_SECRET`, plus `ADMIN_EMAIL` and a strong `ADMIN_PASSWORD`.
   - Razorpay **live** keys.
   - `UPLOAD_DIR`: a folder **outside** the app folder (for example `/home/<user>/vedyana-uploads`), so photos and review videos survive redeploys.
4. Deploy. On first start the database is created and seeded and the owner account is created.
5. Point **vedyana.com** to the app (Domains in hPanel) and enable SSL. Do this only after you have tested the store on Hostinger's temporary URL.
6. Sign in at `/admin` and change the password (**Team & password**).

Every push to the branch redeploys. Your data (orders, edits, uploads) is not touched by a deploy.

### Go-live checklist
- [ ] **Razorpay:** add a webhook. Dashboard → Webhooks → URL `https://vedyana.com/api/razorpay/webhook`, events `payment.captured` and `order.paid`. Use the secret you choose there as `RAZORPAY_WEBHOOK_SECRET`. This catches payments when a customer closes the browser before returning.
- [ ] **Shiprocket:** fill in `SHIPROCKET_EMAIL` and `SHIPROCKET_PASSWORD` (an API user from Settings → API) and `SHIPROCKET_PICKUP_LOCATION` (the exact pickup name). Then add the tracking webhook: Settings → API → Webhooks, URL `https://vedyana.com/api/shiprocket/webhook`, with `SHIPROCKET_WEBHOOK_TOKEN` as the token (it is sent in the `x-api-key` header).
- [ ] **WhatsApp:** connect a provider ([docs/WHATSAPP.md](docs/WHATSAPP.md)).
- [ ] **Admin → Products:** set the **HSN code** and confirm the **GST rate** with your CA. Invoices show a warning until the HSN code is set.
- [ ] **Admin → Home page & FAQ → Certificates:** upload the FSSAI, ISO and GMP certificates.
- [ ] **Admin → Settings:** check the business details, shipping fee, COD rules, and the GA4 and Meta Pixel IDs.
- [ ] Have someone check the **policy pages** (Admin → Pages & policies), and the product wording against FSSAI and AYUSH advertising rules.
- [ ] Place a real ₹1 test order with a 100%-off coupon and a live UPI payment, then cancel it.
- [ ] Old Shopify links (`/products/...`, `/collections/...`, `/pages/...`, `/policies/...`) keep working or redirect. Submit `https://vedyana.com/sitemap.xml` in Google Search Console.

## 3. Daily work for the team

**Admin → Orders**
| Tab | What to do |
|---|---|
| **To confirm** | COD orders waiting for confirmation. A card turns orange with **CALL NOW** after the time set in Settings (default 2 h). Call, or press **WhatsApp** for a ready-made confirmation message, then press **Confirm**, **Not reachable** (counts the attempt) or **Cancel**. |
| **To ship** | Confirmed orders, oldest first. Open an order → **Push to Shiprocket** (assigns a courier and AWB), schedule the pickup in Shiprocket and print the label there. Or type the courier and AWB yourself and tick *Mark as shipped*. |
| **Shipped** | Updates to *Delivered* or *RTO* automatically from Shiprocket, or you can change it by hand. |
| **Payment pending** | Online orders where payment did not finish. Send a **Payment reminder** from the order page. |

Every status change is recorded on the order's timeline, with who made it, and sends the matching WhatsApp message.

### Recommended COD workflow
1. The customer places a COD order. They immediately get the **cod_confirmation** WhatsApp message with a one-tap link (`/c/…`), where they can **confirm**, **fix the address**, **pay online instead** (and get free shipping), or **cancel**.
2. Most customers confirm themselves, and the order moves to *To ship* without a phone call.
3. Orders still unconfirmed after 2 hours are flagged **CALL NOW**. Call between 10 am and 7 pm, and log each try with **Not reachable**.
4. After 3 failed attempts (configurable), cancel the order. Stock is added back automatically.
5. Ship confirmed orders the same or next day. Fast dispatch is the biggest factor in lowering COD returns (RTO).

Tip: to reduce RTO further, add a small COD fee or a prepaid discount in **Settings → Checkout & delivery**. The checkout then shows customers how much they save by paying online.

**Reviews:** new reviews (with photos or videos) wait in **Reviews → Pending**. Approve or reject them, and mark the best ones **Feature on home**. After delivery, customers get a review link on WhatsApp. Reviews from that link, or from a phone number that has ordered, get a *Verified buyer* badge.

## 4. For developers

```
src/app/(store)      storefront pages and server actions
src/app/admin        admin (login + panel)
src/app/api          webhooks, review upload, admin upload, CSV export
src/db/schema.ts     database tables (money is stored in paise)
src/lib              orders, pricing, GST, Razorpay, Shiprocket, WhatsApp, cached reads
scripts/             db-setup (migrations + seed)
drizzle/             SQL migrations
```

- To change the database: edit `src/db/schema.ts`, run `npm run db:generate`, commit the new file in `drizzle/`, and `db:setup` applies it on the next deploy.
- Storefront reads are cached (`'use cache'` with tags); admin saves refresh them with `updateTag`.
- Checks: `npm run lint`, `npm run typecheck`, `npm run build`.
