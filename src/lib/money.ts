/** All money is in paise (integer). ₹1 = 100 paise. */
export function formatINR(paise: number, opts: { decimals?: boolean } = {}) {
  const rupees = paise / 100;
  const decimals = opts.decimals ?? !Number.isInteger(rupees);
  return (
    "₹" +
    rupees.toLocaleString("en-IN", {
      minimumFractionDigits: decimals ? 2 : 0,
      maximumFractionDigits: decimals ? 2 : 0,
    })
  );
}

export const rupeesToPaise = (r: number | string) => Math.round(Number(r) * 100);
export const paiseToRupees = (p: number) => (p / 100).toFixed(2).replace(/\.00$/, "");

/** Splits a tax-inclusive amount into taxable value + tax for a GST rate (e.g. 5). */
export function splitGst(inclusivePaise: number, ratePercent: number) {
  const taxable = Math.round((inclusivePaise * 100) / (100 + ratePercent));
  return { taxable, tax: inclusivePaise - taxable };
}
