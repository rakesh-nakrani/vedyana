import type { OrderStatus } from "@/db/schema";

export type ActionResult = { ok?: boolean; message?: string; error?: string } | undefined;

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending_payment: "Payment pending",
  awaiting_confirmation: "To confirm (COD)",
  confirmed: "Confirmed",
  packed: "Packed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  rto: "RTO",
};

const STATUS_CLS: Record<OrderStatus, string> = {
  pending_payment: "bg-slate-100 text-slate-600",
  awaiting_confirmation: "bg-amber-100 text-amber-800",
  confirmed: "bg-blue-100 text-blue-800",
  packed: "bg-indigo-100 text-indigo-800",
  shipped: "bg-violet-100 text-violet-800",
  delivered: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-700",
  rto: "bg-orange-100 text-orange-800",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-[11.5px] font-semibold ${STATUS_CLS[status]}`}>{STATUS_LABEL[status]}</span>;
}

export function PayBadge({ method, status }: { method: "cod" | "online"; status: string }) {
  if (method === "cod") return <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11.5px] font-semibold text-amber-700 ring-1 ring-amber-200">COD{status === "paid" ? " · collected" : ""}</span>;
  return (
    <span className={`rounded-full px-2 py-0.5 text-[11.5px] font-semibold ring-1 ${status === "paid" ? "bg-green-50 text-green-700 ring-green-200" : "bg-slate-50 text-slate-600 ring-slate-200"}`}>
      {status === "paid" ? "Prepaid" : `Online · ${status}`}
    </span>
  );
}

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-sans text-xl font-bold text-slate-900 sm:text-2xl">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

const dt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
const d = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
export const fmtDateTime = (x: Date | string) => dt.format(new Date(x));
export const fmtDate = (x: Date | string) => d.format(new Date(x));

export function ago(x: Date, now: number) {
  const mins = Math.max(0, Math.round((now - new Date(x).getTime()) / 60000));
  if (mins < 60) return `${mins}m ago`;
  const h = Math.round(mins / 60);
  if (h < 48) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="a-card p-10 text-center text-sm text-slate-500">{children}</div>;
}

/** Current time for server-rendered admin pages (each request renders fresh). */
export const requestTime = () => Date.now();
