import { connection } from "next/server";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { contactMessages } from "@/db/schema";
import { formatPhone } from "@/lib/india";
import { waLink } from "@/lib/whatsapp";
import { Empty, PageHeader, fmtDateTime } from "@/components/admin/ui";
import { markMessage } from "../actions/content";

export const metadata = { title: "Messages" };

export default async function Inbox() {
  await connection();
  const rows = await db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt)).limit(200);
  return (
    <>
      <PageHeader title="Messages" subtitle="Sent from the Contact page." />
      {!rows.length && <Empty>No messages yet.</Empty>}
      <div className="space-y-3">
        {rows.map((m) => (
          <article key={m.id} className={`a-card p-4 ${m.isRead ? "opacity-70" : "ring-2 ring-brand-100"}`}>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold">{m.name}</span>
              <a href={`tel:+91${m.phone}`} className="text-sm text-brand">{formatPhone(m.phone)}</a>
              <span className="ml-auto text-xs text-slate-400">{fmtDateTime(m.createdAt)}</span>
            </div>
            <p className="mt-2 whitespace-pre-line text-sm">{m.message}</p>
            <form action={markMessage} className="mt-3 flex flex-wrap gap-2">
              <input type="hidden" name="id" value={m.id} />
              <a href={waLink(m.phone, `Hi ${m.name.split(" ")[0]}, this is Vedyana replying to your message.`)} target="_blank" rel="noopener" className="a-btn-ghost text-green-700">Reply on WhatsApp</a>
              <button name="what" value={m.isRead ? "unread" : "read"} className="a-btn-ghost">{m.isRead ? "Mark unread" : "Mark read"}</button>
              <button name="what" value="delete" className="a-btn-ghost text-red-600">Delete</button>
            </form>
          </article>
        ))}
      </div>
    </>
  );
}
