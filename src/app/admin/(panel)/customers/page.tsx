import Link from "next/link";
import { connection } from "next/server";
import { desc, like, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { customers, orders } from "@/db/schema";
import { formatPhone } from "@/lib/india";
import { formatINR } from "@/lib/money";
import { PageHeader, fmtDate } from "@/components/admin/ui";

export const metadata = { title: "Customers" };

export default async function CustomersPage({ searchParams }: PageProps<"/admin/customers">) {
  await connection();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const spent = sql<number>`(SELECT coalesce(sum(${orders.total}),0) FROM ${orders} WHERE ${orders.customerId} = ${customers.id} AND ${orders.status} = 'delivered')`;
  const rows = await db
    .select({ c: customers, spent })
    .from(customers)
    .where(q ? or(like(customers.phone, `%${q.replace(/\D/g, "")}%`), like(customers.name, `%${q}%`)) : undefined)
    .orderBy(desc(customers.createdAt))
    .limit(300);
  return (
    <>
      <PageHeader title="Customers" subtitle="Everyone who has placed an order. The phone number is the customer ID.">
        <form className="flex gap-2">
          <input name="q" defaultValue={q} placeholder="Phone or name" className="a-input w-48" />
          <button className="a-btn-ghost">Search</button>
        </form>
        <a href="/api/admin/customers.csv" className="a-btn-ghost">Export CSV</a>
      </PageHeader>
      <div className="a-card overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-2.5">Name</th>
              <th className="px-4 py-2.5">Phone</th>
              <th className="px-4 py-2.5">City</th>
              <th className="px-4 py-2.5 text-right">Orders</th>
              <th className="px-4 py-2.5 text-right">Delivered value</th>
              <th className="px-4 py-2.5">Since</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map(({ c, spent }) => (
              <tr key={c.id}>
                <td className="px-4 py-2.5 font-medium">{c.name}</td>
                <td className="px-4 py-2.5"><Link href={`/admin/orders?q=${c.phone}`} className="text-brand">{formatPhone(c.phone)}</Link></td>
                <td className="px-4 py-2.5 text-slate-500">{c.lastAddress?.city}</td>
                <td className="px-4 py-2.5 text-right">{c.ordersCount}</td>
                <td className="px-4 py-2.5 text-right">{formatINR(Number(spent))}</td>
                <td className="px-4 py-2.5 text-xs text-slate-500">{fmtDate(c.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
