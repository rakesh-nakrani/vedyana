import type { FullOrder } from "@/lib/orders";
import type { StoreSettings } from "@/lib/settings-defaults";
import { addressText } from "@/lib/orders";
import { splitGst } from "@/lib/money";
import { stateCode } from "@/lib/india";
import { rupeesInWords } from "@/lib/words";
import { PrintButton } from "./print-button";

const r2 = (paise: number) => (paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dateFmt = new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

type Line = { description: string; hsn: string; qty: number; rate: number; gross: number; taxable: number; tax: number; gstRate: number };

/** Builds GST lines. Prices are tax-inclusive; discounts are spread across items in proportion. */
function invoiceLines(order: FullOrder): Line[] {
  const totalDiscount = order.discount + order.prepaidDiscount;
  const gross = order.items.reduce((s, i) => s + i.lineTotal, 0) || 1;
  let allocated = 0;
  const lines: Line[] = order.items.map((i, idx) => {
    const share = idx === order.items.length - 1 ? totalDiscount - allocated : Math.round((totalDiscount * i.lineTotal) / gross);
    allocated += share;
    const net = i.lineTotal - share;
    const rate = Number(i.gstRate);
    const { taxable, tax } = splitGst(net, rate);
    return { description: `${i.productName} (${i.variantLabel})`, hsn: i.hsnCode, qty: i.quantity, rate: Math.round(taxable / i.quantity), gross: net, taxable, tax, gstRate: rate };
  });
  const charges = order.shippingFee + order.codFee;
  if (charges > 0) {
    const rate = Math.max(0, ...order.items.map((i) => Number(i.gstRate)));
    const { taxable, tax } = splitGst(charges, rate);
    lines.push({ description: order.codFee ? "Shipping & COD charges" : "Shipping charges", hsn: "", qty: 1, rate: taxable, gross: charges, taxable, tax, gstRate: rate });
  }
  return lines;
}

export function Invoice({ order, store }: { order: FullOrder; store: StoreSettings }) {
  const lines = invoiceLines(order);
  const intra = order.state.toLowerCase() === store.state.toLowerCase();
  const taxable = lines.reduce((s, l) => s + l.taxable, 0);
  const tax = lines.reduce((s, l) => s + l.tax, 0);
  const missingHsn = order.items.some((i) => !i.hsnCode);

  return (
    <div className="mx-auto max-w-[820px] bg-white p-6 text-[12.5px] leading-5 text-slate-800 sm:p-10 print:max-w-none print:p-0">
      <div className="no-print mb-6 flex items-center justify-between gap-3">
        <p className="text-sm text-slate-500">Use “Print / Save as PDF” to download.</p>
        <PrintButton />
      </div>
      {missingHsn && (
        <p className="no-print mb-4 rounded-lg bg-amber-50 px-3 py-2 text-amber-800">
          HSN code is missing for a product. Add it in Admin → Products before sharing this invoice.
        </p>
      )}
      <header className="flex items-start justify-between gap-6 border-b-2 border-slate-800 pb-4">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/logo.png" alt="Vedyana" className="h-9 w-auto" />
          <p className="mt-3 font-bold">{store.legalName}</p>
          <p>{store.address}, {store.city}, {store.state} - {store.pincode}</p>
          <p>GSTIN: <strong>{store.gstin}</strong> · State: {store.state} ({stateCode(store.state)})</p>
          {store.fssai && <p>FSSAI Lic. No.: {store.fssai}</p>}
          <p>{store.email} · +91 {store.phone}</p>
        </div>
        <div className="text-right">
          <h1 className="font-sans text-xl font-bold tracking-wide">TAX INVOICE</h1>
          <p className="mt-2">Invoice No: <strong>{order.invoiceNumber ?? "—"}</strong></p>
          <p>Invoice Date: {order.invoiceDate ? dateFmt.format(order.invoiceDate) : "—"}</p>
          <p>Order No: {order.orderNumber}</p>
          <p>Order Date: {dateFmt.format(order.createdAt)}</p>
          <p>Payment: {order.paymentMethod === "cod" ? "Cash on Delivery" : `Prepaid${order.razorpayPaymentId ? ` (${order.razorpayPaymentId})` : ""}`}</p>
        </div>
      </header>

      <section className="grid grid-cols-2 gap-6 border-b border-slate-300 py-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Bill to / Ship to</p>
          <p className="mt-1 font-semibold">{order.name}</p>
          <p>{addressText(order.address)}</p>
          <p>Phone: +91 {order.phone}</p>
        </div>
        <div className="text-right">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Place of supply</p>
          <p className="mt-1 font-semibold">{order.state} ({stateCode(order.state) || "—"})</p>
          <p>Reverse charge: No</p>
        </div>
      </section>

      <table className="mt-4 w-full border-collapse">
        <thead>
          <tr className="border-y border-slate-800 bg-slate-50 text-left text-[11px] uppercase tracking-wide">
            <th className="py-2 pr-2">#</th>
            <th className="py-2 pr-2">Description</th>
            <th className="py-2 pr-2">HSN</th>
            <th className="py-2 pr-2 text-right">Qty</th>
            <th className="py-2 pr-2 text-right">Rate</th>
            <th className="py-2 pr-2 text-right">Taxable</th>
            {intra ? (
              <>
                <th className="py-2 pr-2 text-right">CGST</th>
                <th className="py-2 pr-2 text-right">SGST</th>
              </>
            ) : (
              <th className="py-2 pr-2 text-right">IGST</th>
            )}
            <th className="py-2 text-right">Total</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((l, i) => {
            const half = Math.floor(l.tax / 2);
            return (
              <tr key={i} className="border-b border-slate-200 align-top">
                <td className="py-2 pr-2">{i + 1}</td>
                <td className="py-2 pr-2">{l.description}</td>
                <td className="py-2 pr-2">{l.hsn || "—"}</td>
                <td className="py-2 pr-2 text-right">{l.qty}</td>
                <td className="py-2 pr-2 text-right">{r2(l.rate)}</td>
                <td className="py-2 pr-2 text-right">{r2(l.taxable)}</td>
                {intra ? (
                  <>
                    <td className="py-2 pr-2 text-right">{r2(half)}<br /><span className="text-[10.5px] text-slate-500">@{l.gstRate / 2}%</span></td>
                    <td className="py-2 pr-2 text-right">{r2(l.tax - half)}<br /><span className="text-[10.5px] text-slate-500">@{l.gstRate / 2}%</span></td>
                  </>
                ) : (
                  <td className="py-2 pr-2 text-right">{r2(l.tax)}<br /><span className="text-[10.5px] text-slate-500">@{l.gstRate}%</span></td>
                )}
                <td className="py-2 text-right font-semibold">{r2(l.gross)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="mt-4 flex flex-col-reverse justify-between gap-6 sm:flex-row">
        <div className="max-w-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Amount in words</p>
          <p className="mt-1 font-semibold">{rupeesInWords(order.total)}</p>
          {(order.discount > 0 || order.prepaidDiscount > 0) && (
            <p className="mt-2 text-slate-500">Includes discount of ₹{r2(order.discount + order.prepaidDiscount)} applied to item values.</p>
          )}
        </div>
        <dl className="w-full space-y-1 sm:w-64">
          <div className="flex justify-between"><dt>Taxable value</dt><dd>₹{r2(taxable)}</dd></div>
          {intra ? (
            <>
              <div className="flex justify-between"><dt>CGST</dt><dd>₹{r2(lines.reduce((s, l) => s + Math.floor(l.tax / 2), 0))}</dd></div>
              <div className="flex justify-between"><dt>SGST</dt><dd>₹{r2(lines.reduce((s, l) => s + (l.tax - Math.floor(l.tax / 2)), 0))}</dd></div>
            </>
          ) : (
            <div className="flex justify-between"><dt>IGST</dt><dd>₹{r2(tax)}</dd></div>
          )}
          <div className="flex justify-between border-t-2 border-slate-800 pt-1.5 text-[14px] font-bold"><dt>Grand total</dt><dd>₹{r2(order.total)}</dd></div>
        </dl>
      </div>

      <footer className="mt-10 flex items-end justify-between border-t border-slate-300 pt-4 text-[11px] text-slate-500">
        <p>This is a computer-generated invoice and does not require a signature.<br />Thank you for choosing {store.name}.</p>
        <p className="text-right">For {store.legalName}<br /><br />Authorised Signatory</p>
      </footer>
    </div>
  );
}
