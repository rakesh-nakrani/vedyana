import { connection } from "next/server";
import { readSetting } from "@/lib/data";
import { razorpayConfigured } from "@/lib/razorpay";
import { shiprocketConfigured } from "@/lib/shiprocket";
import { whatsappProvider } from "@/lib/whatsapp";
import { siteUrl } from "@/lib/site";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { PageHeader } from "@/components/admin/ui";
import { saveAnalytics, saveCommerce, saveStore } from "../actions/content";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  await connection();
  const [s, c, a] = await Promise.all([readSetting("store"), readSetting("commerce"), readSetting("analytics")]);
  const rs = (p: number) => String(p / 100);
  const base = siteUrl();
  return (
    <>
      <PageHeader title="Settings" />
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="a-card p-4">
          <h2 className="mb-3 font-bold">Checkout & delivery</h2>
          <ActionForm action={saveCommerce} className="grid gap-3 sm:grid-cols-2">
            <Check name="codEnabled" label="Cash on delivery available" on={c.codEnabled} />
            <Check name="freeShippingPrepaid" label="Free shipping on all prepaid orders" on={c.freeShippingPrepaid} />
            <In name="shippingFee" label="Shipping fee ₹" v={rs(c.shippingFee)} />
            <In name="freeShippingMin" label="Free shipping above ₹ (0 = off)" v={rs(c.freeShippingMin)} />
            <In name="codFee" label="Extra COD fee ₹" v={rs(c.codFee)} />
            <In name="codMaxOrder" label="Max COD order ₹ (0 = no limit)" v={rs(c.codMaxOrder)} />
            <In name="prepaidDiscountPercent" label="Online payment discount %" v={String(c.prepaidDiscountPercent)} />
            <In name="prepaidDiscountMax" label="Max online discount ₹ (0 = no cap)" v={rs(c.prepaidDiscountMax)} />
            <In name="codConfirmCallAfterHours" label="Call unconfirmed COD after (hours)" v={String(c.codConfirmCallAfterHours)} />
            <In name="maxCallAttempts" label="Call attempts before cancelling" v={String(c.maxCallAttempts)} />
            <In name="dispatchText" label="Dispatch promise" v={c.dispatchText} />
            <In name="deliveryText" label="Delivery promise" v={c.deliveryText} />
            <In name="orderPrefix" label="Order number prefix" v={c.orderPrefix} />
            <In name="invoicePrefix" label="Invoice prefix" v={c.invoicePrefix} />
            <div className="sm:col-span-2"><SubmitButton>Save</SubmitButton></div>
          </ActionForm>
        </section>

        <section className="a-card p-4">
          <h2 className="mb-3 font-bold">Business details (footer, invoice, contact)</h2>
          <ActionForm action={saveStore} className="grid gap-3 sm:grid-cols-2">
            <In name="name" label="Brand name" v={s.name} />
            <In name="legalName" label="Legal name (invoice)" v={s.legalName} />
            <In name="tagline" label="Tagline" v={s.tagline} />
            <In name="phone" label="Phone (10 digits)" v={s.phone} />
            <In name="whatsapp" label="WhatsApp (10 digits)" v={s.whatsapp} />
            <In name="email" label="Email" v={s.email} />
            <In name="supportHours" label="Support hours" v={s.supportHours} />
            <In name="address" label="Address" v={s.address} />
            <In name="city" label="City" v={s.city} />
            <In name="state" label="State (decides CGST+SGST vs IGST)" v={s.state} />
            <In name="pincode" label="Pincode" v={s.pincode} />
            <In name="gstin" label="GSTIN" v={s.gstin} />
            <In name="fssai" label="FSSAI licence no." v={s.fssai} />
            <In name="udyam" label="Udyam no." v={s.udyam} />
            <In name="instagram" label="Instagram URL" v={s.instagram} />
            <In name="facebook" label="Facebook URL" v={s.facebook} />
            <div className="sm:col-span-2"><SubmitButton>Save</SubmitButton></div>
          </ActionForm>
        </section>

        <section className="a-card p-4">
          <h2 className="mb-3 font-bold">Tracking (ads & analytics)</h2>
          <ActionForm action={saveAnalytics} className="grid gap-3 sm:grid-cols-2">
            <In name="ga4Id" label="Google Analytics 4 ID" v={a.ga4Id} />
            <In name="metaPixelId" label="Meta (Facebook) Pixel ID" v={a.metaPixelId} />
            <div className="sm:col-span-2"><SubmitButton>Save</SubmitButton></div>
          </ActionForm>
        </section>

        <section className="a-card p-4">
          <h2 className="mb-1 font-bold">Connections</h2>
          <p className="mb-3 text-xs text-slate-500">Keys live in the server&apos;s <code>.env</code> file (never in the admin), see README.</p>
          <ul className="space-y-2 text-sm">
            <Status ok={razorpayConfigured()} label="Razorpay (online payments)" hint={`Webhook URL: ${base}/api/razorpay/webhook`} />
            <Status ok={shiprocketConfigured()} label="Shiprocket (shipping)" hint={`Webhook URL: ${base}/api/shiprocket/webhook`} />
            <Status ok={whatsappProvider() !== "none"} label={`WhatsApp automation (${whatsappProvider()})`} hint="See docs/WHATSAPP.md" />
          </ul>
        </section>
      </div>
    </>
  );
}

function In({ name, label, v }: { name: string; label: string; v: string }) {
  return (
    <label className="block">
      <span className="a-label">{label}</span>
      <input name={name} defaultValue={v} className="a-input" />
    </label>
  );
}
function Check({ name, label, on }: { name: string; label: string; on: boolean }) {
  return (
    <label className="flex items-center gap-2 text-sm font-semibold">
      <input type="checkbox" name={name} defaultChecked={on} /> {label}
    </label>
  );
}
function Status({ ok, label, hint }: { ok: boolean; label: string; hint: string }) {
  return (
    <li className="rounded-lg bg-slate-50 p-3">
      <p className="font-semibold">{ok ? "🟢" : "⚪️"} {label} — {ok ? "connected" : "not set up"}</p>
      <p className="mt-0.5 break-all text-xs text-slate-500">{hint}</p>
    </li>
  );
}
