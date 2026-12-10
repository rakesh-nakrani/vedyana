# WhatsApp automation

The store sends **no emails**. Every customer update goes to WhatsApp, on the phone number they entered at checkout.

## What gets sent, and when

| Event (template name) | Sent when | Parameters `{{1}}…` |
|---|---|---|
| `vedyana_cod_confirmation` | A COD order is placed | 1 first name, 2 order no., 3 items, 4 amount, 5 address, 6 **confirm link** |
| `vedyana_payment_received` | Online payment succeeds | 1 first name, 2 amount, 3 order no., 4 order link |
| `vedyana_order_confirmed` | A COD order is confirmed (by the customer or the team) | 1 first name, 2 order no., 3 order link |
| `vedyana_order_shipped` | The order is marked shipped (manually or by Shiprocket) | 1 first name, 2 order no., 3 courier, 4 tracking link |
| `vedyana_order_delivered` | Delivered | 1 first name, 2 order no., 3 **review link** |
| `vedyana_order_cancelled` | Cancelled | 1 first name, 2 order no. |
| `vedyana_payment_pending` | Sent by hand from the admin (payment reminder) | 1 first name, 2 order no., 3 pay link |

The exact wording of each message is in `src/lib/whatsapp.ts` (`eventText`). Copy it when you create the templates. The links in the messages work without any login; each contains a private token for that one order.

Every attempt, whether sent, failed or skipped, is recorded in **Admin → order → WhatsApp message log**.

## Choose a provider (`WHATSAPP_PROVIDER` in `.env`)

### `none` (default)
Nothing is sent automatically. The team uses the green **WhatsApp the customer** buttons on each order, which open WhatsApp (or WhatsApp Business) with the message already typed. This works on day one at no cost.

### `webhook`: AiSensy, Interakt, WATI, Gallabox, Pabbly or Zapier
Recommended. These Indian BSPs are cheap, manage the template approval for you, and give you a shared team inbox.

For every event the store POSTs this JSON to `WHATSAPP_WEBHOOK_URL`:
```json
{
  "event": "cod_confirmation",
  "template": "vedyana_cod_confirmation",
  "phone": "919876543210",
  "name": "Asha Patel",
  "first_name": "Asha",
  "order_number": "VD1042",
  "total": 548,
  "payment_method": "cod",
  "items": "Suprabhat Churna (100 g) × 1",
  "address": "12 Shanti Nagar, Surat, Gujarat - 395006",
  "courier": null, "awb": null, "tracking_url": null,
  "links": { "confirm": "https://vedyana.com/c/…", "order": "…", "invoice": "…", "review": "…", "pay": "…" },
  "params": ["Asha", "VD1042", "Suprabhat Churna (100 g) × 1", "₹548", "12 Shanti Nagar, Surat…", "https://vedyana.com/c/…"],
  "text": "Namaste Asha 🙏 …full message…"
}
```
Every request carries an `X-Vedyana-Signature` header: the hex HMAC-SHA256 of the raw body, keyed with `WHATSAPP_WEBHOOK_SECRET`. Set a secret and check the signature if your tool supports it.

- **AiSensy or Interakt:** create a campaign/API per template, or use Pabbly Connect. Its webhook trigger receives the JSON above, and its AiSensy/Interakt action sends the template, mapping `params[0]`, `params[1]` and so on to `{{1}}`, `{{2}}` and so on.
- **WATI:** the same through Pabbly/Make, or point the webhook to a small Pabbly flow that calls WATI's `sendTemplateMessage`.

### `meta`: WhatsApp Cloud API directly
The cheapest per message and has no BSP fee, but you manage the templates yourself in Meta Business Manager.
1. In Meta Business Manager, create a WhatsApp Business Account and add your number.
2. Create the seven templates above with **exactly** those names, category *Utility*, language `en` (or set `META_WA_TEMPLATE_LANG`), and the body parameters in the order listed.
3. Set `META_WA_TOKEN` (a permanent system-user token) and `META_WA_PHONE_NUMBER_ID`.

## Good practice
- Keep these messages **Utility** templates. Order updates are cheap, while marketing messages cost more and need opt-in. The checkout asks for WhatsApp marketing opt-in separately; it is stored per customer (`customers.whatsapp_opt_in`) and exported in the customer CSV.
- Reply quickly to customers who answer a message. A reply opens a free 24-hour service window.
- The COD confirmation link usually confirms most orders without a call. Keep the message short and the link at the end.
