import { connection } from "next/server";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { coupons } from "@/db/schema";
import { formatINR } from "@/lib/money";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { PageHeader, fmtDate } from "@/components/admin/ui";
import { deleteCoupon, saveCoupon } from "../actions/content";

export const metadata = { title: "Coupons" };
type Coupon = typeof coupons.$inferSelect;

const day = (d: Date | null) => (d ? new Date(d.getTime() + 330 * 60000).toISOString().slice(0, 10) : "");

export default async function CouponsPage() {
  await connection();
  const rows = await db.select().from(coupons).orderBy(desc(coupons.createdAt));
  return (
    <>
      <PageHeader title="Coupons" subtitle="Customers enter the code at checkout." />
      <section className="a-card mb-5 p-4">
        <h2 className="mb-3 font-bold">New coupon</h2>
        <CouponForm />
      </section>
      <div className="space-y-3">
        {rows.map((c) => (
          <details key={c.id} className="a-card p-4">
            <summary className="flex cursor-pointer flex-wrap items-center gap-3">
              <span className="font-mono font-bold">{c.code}</span>
              <span className="text-sm">{c.type === "percent" ? `${c.value}% off` : `${formatINR(c.value)} off`}{c.minOrder ? ` over ${formatINR(c.minOrder)}` : ""}</span>
              {c.prepaidOnly && <span className="rounded bg-blue-50 px-1.5 text-[11px] font-semibold text-blue-700">Prepaid only</span>}
              {!c.isActive && <span className="rounded bg-slate-200 px-1.5 text-[11px] font-semibold">Off</span>}
              <span className="ml-auto text-xs text-slate-500">Used {c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ""}{c.endsAt ? ` · ends ${fmtDate(c.endsAt)}` : ""}</span>
            </summary>
            <div className="mt-4 border-t border-slate-100 pt-4">
              <CouponForm c={c} />
              <form action={deleteCoupon} className="mt-2">
                <input type="hidden" name="id" value={c.id} />
                <SubmitButton className="text-sm font-semibold text-red-600" confirm={`Delete ${c.code}?`}>Delete coupon</SubmitButton>
              </form>
            </div>
          </details>
        ))}
      </div>
    </>
  );
}

function CouponForm({ c }: { c?: Coupon }) {
  return (
    <ActionForm action={saveCoupon} className="grid gap-3 sm:grid-cols-3" resetOnSuccess={!c}>
      <input type="hidden" name="id" value={c?.id ?? ""} />
      <L label="Code"><input name="code" defaultValue={c?.code} className="a-input uppercase" required /></L>
      <L label="Type">
        <select name="type" defaultValue={c?.type ?? "percent"} className="a-input">
          <option value="percent">% off</option>
          <option value="flat">₹ off</option>
        </select>
      </L>
      <L label="Value (% or ₹)"><input name="value" type="number" step="any" defaultValue={c ? (c.type === "flat" ? c.value / 100 : c.value) : ""} className="a-input" required /></L>
      <L label="Minimum order ₹"><input name="minOrder" type="number" defaultValue={c ? c.minOrder / 100 : 0} className="a-input" /></L>
      <L label="Max discount ₹ (0 = no cap)"><input name="maxDiscount" type="number" defaultValue={c ? c.maxDiscount / 100 : 0} className="a-input" /></L>
      <L label="Total uses (0 = unlimited)"><input name="usageLimit" type="number" defaultValue={c?.usageLimit ?? 0} className="a-input" /></L>
      <L label="Starts (optional)"><input name="startsAt" type="date" defaultValue={day(c?.startsAt ?? null)} className="a-input" /></L>
      <L label="Ends (optional)"><input name="endsAt" type="date" defaultValue={day(c?.endsAt ?? null)} className="a-input" /></L>
      <L label="Note (internal)"><input name="description" defaultValue={c?.description} className="a-input" /></L>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-3">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="prepaidOnly" defaultChecked={c?.prepaidOnly} /> Only for online payment</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isActive" defaultChecked={c?.isActive ?? true} /> Active</label>
        <SubmitButton>{c ? "Save" : "Create coupon"}</SubmitButton>
      </div>
    </ActionForm>
  );
}

function L({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="a-label">{label}</span>
      {children}
    </label>
  );
}
