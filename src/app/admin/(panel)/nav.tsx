"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { logout } from "./actions/session";

const ITEMS = [
  { href: "/admin", label: "Dashboard", exact: true },
  { href: "/admin/orders?tab=confirm", match: "/admin/orders", label: "Orders", count: "confirm" as const },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/reviews", label: "Reviews", count: "reviews" as const },
  { href: "/admin/coupons", label: "Coupons" },
  { href: "/admin/customers", label: "Customers" },
  { href: "/admin/content", label: "Home page & FAQ" },
  { href: "/admin/pages", label: "Pages & policies" },
  { href: "/admin/inbox", label: "Messages", count: "inbox" as const },
  { href: "/admin/settings", label: "Settings" },
  { href: "/admin/users", label: "Team & password" },
];

export function AdminNav({ counts, admin }: { counts: Record<"confirm" | "ship" | "reviews" | "inbox", number>; admin: { name: string; role: string } }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  return (
    <>
      <button type="button" onClick={() => setOpen(!open)} className="absolute right-3 top-2.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-semibold lg:hidden">
        {open ? "Close" : "Menu"}
        {counts.confirm > 0 && !open && <span className="ml-1.5 rounded-full bg-amber-500 px-1.5 text-xs text-white">{counts.confirm}</span>}
      </button>
      <nav className={`${open ? "block" : "hidden"} border-t border-slate-100 px-3 pb-4 lg:block lg:border-0`}>
        <ul className="space-y-0.5 pt-2">
          {ITEMS.map((it) => {
            const c = it.count ? counts[it.count] : 0;
            const active = it.exact ? pathname === it.href : pathname.startsWith(it.match ?? it.href);
            return (
              <li key={it.href}>
                <Link
                  href={it.href}
                  onClick={() => setOpen(false)}
                  className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm font-semibold ${active ? "bg-brand-50 text-brand" : "text-slate-600 hover:bg-slate-50"}`}
                >
                  {it.label}
                  {c > 0 && <span className={`rounded-full px-1.5 text-xs text-white ${it.count === "confirm" ? "bg-amber-500" : "bg-brand"}`}>{c}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="mt-4 border-t border-slate-100 px-3 pt-4 text-xs text-slate-500">
          <p>Signed in as <strong className="text-slate-700">{admin.name}</strong> ({admin.role})</p>
          <div className="mt-2 flex gap-3">
            <Link href="/" target="_blank" className="font-semibold text-brand">View store ↗</Link>
            <form action={logout}><button className="font-semibold text-red-600">Sign out</button></form>
          </div>
        </div>
      </nav>
    </>
  );
}
