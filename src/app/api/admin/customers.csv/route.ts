import { desc } from "drizzle-orm";
import { db } from "@/db";
import { customers } from "@/db/schema";
import { getAdmin } from "@/lib/auth";

const cell = (v: unknown) => {
  const s = String(v ?? "");
  // neutralise spreadsheet formulas and quote every cell
  return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};

export async function GET() {
  if (!(await getAdmin())) return new Response("Unauthorized", { status: 401 });
  const rows = await db.select().from(customers).orderBy(desc(customers.createdAt));
  const lines = [
    ["Name", "Phone", "City", "State", "Pincode", "Orders", "WhatsApp opt-in", "Created"].map(cell).join(","),
    ...rows.map((c) =>
      [c.name, c.phone, c.lastAddress?.city, c.lastAddress?.state, c.lastAddress?.pincode, c.ordersCount, c.whatsappOptIn ? "yes" : "no", c.createdAt.toISOString()].map(cell).join(","),
    ),
  ];
  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="vedyana-customers.csv"`, "Cache-Control": "no-store" },
  });
}
