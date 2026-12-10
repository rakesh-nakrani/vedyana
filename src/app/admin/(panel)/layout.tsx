import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { contactMessages, orders, reviews } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { AdminNav } from "./nav";

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="p-8"><div className="h-40 animate-pulse rounded-xl bg-slate-200" /></div>}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}

async function Shell({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const [toConfirm, toShip, pendingReviews, unread] = await Promise.all([
    db.select({ n: sql<number>`count(*)` }).from(orders).where(eq(orders.status, "awaiting_confirmation")),
    db.select({ n: sql<number>`count(*)` }).from(orders).where(sql`${orders.status} IN ('confirmed','packed')`),
    db.select({ n: sql<number>`count(*)` }).from(reviews).where(eq(reviews.status, "pending")),
    db.select({ n: sql<number>`count(*)` }).from(contactMessages).where(and(eq(contactMessages.isRead, false))),
  ]);
  const counts = {
    confirm: Number(toConfirm[0].n),
    ship: Number(toShip[0].n),
    reviews: Number(pendingReviews[0].n),
    inbox: Number(unread[0].n),
  };
  return (
    <div className="lg:flex">
      <aside className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white lg:fixed lg:inset-y-0 lg:left-0 lg:w-60 lg:border-b-0 lg:border-r">
        <div className="flex h-14 items-center justify-between px-4 lg:h-16">
          <Link href="/admin" className="flex items-center gap-2">
            <Image src="/images/logo.png" alt="Vedyana" width={947} height={275} className="h-6 w-auto" />
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">Admin</span>
          </Link>
        </div>
        <AdminNav counts={counts} admin={{ name: admin.name, role: admin.role }} />
      </aside>
      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:ml-60 lg:p-8">{children}</main>
    </div>
  );
}
