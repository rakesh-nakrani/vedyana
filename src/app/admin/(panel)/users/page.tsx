import { connection } from "next/server";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { adminUsers } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { PageHeader, fmtDateTime } from "@/components/admin/ui";
import { addUser, changeOwnPassword, resetUserPassword, toggleUser } from "../actions/content";

export const metadata = { title: "Team" };

export default async function UsersPage() {
  await connection();
  const me = await requireAdmin();
  const users = me.role === "owner" ? await db.select().from(adminUsers).orderBy(asc(adminUsers.id)) : [];
  return (
    <>
      <PageHeader title="Team & password" />
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="a-card p-4">
          <h2 className="mb-3 font-bold">Change my password</h2>
          <ActionForm action={changeOwnPassword} className="space-y-3" resetOnSuccess>
            <input name="current" type="password" placeholder="Current password" autoComplete="current-password" className="a-input" required />
            <input name="next" type="password" placeholder="New password (10+ characters)" autoComplete="new-password" className="a-input" required />
            <SubmitButton>Change password</SubmitButton>
          </ActionForm>
        </section>

        {me.role === "owner" && (
          <section className="a-card p-4">
            <h2 className="mb-3 font-bold">Add a team member</h2>
            <ActionForm action={addUser} className="grid gap-3 sm:grid-cols-2" resetOnSuccess>
              <input name="name" placeholder="Name" className="a-input" required />
              <input name="email" type="email" placeholder="Email (login)" className="a-input" required />
              <input name="password" type="text" placeholder="Temporary password" className="a-input" required />
              <select name="role" className="a-input">
                <option value="staff">Staff — orders, products, content</option>
                <option value="owner">Owner — also manages the team</option>
              </select>
              <div><SubmitButton>Add</SubmitButton></div>
            </ActionForm>
          </section>
        )}
      </div>

      {me.role === "owner" && (
        <section className="a-card mt-5 divide-y divide-slate-100">
          {users.map((u) => (
            <div key={u.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{u.name} <span className="text-xs font-normal text-slate-500">({u.role}{u.isActive ? "" : ", disabled"})</span></p>
                <p className="text-sm text-slate-500">{u.email} · last login {u.lastLoginAt ? fmtDateTime(u.lastLoginAt) : "never"}</p>
              </div>
              {u.id !== me.id && (
                <>
                  <details>
                    <summary className="cursor-pointer text-sm font-semibold text-brand">Reset password</summary>
                    <ActionForm action={resetUserPassword} className="mt-2 flex gap-2" resetOnSuccess>
                      <input type="hidden" name="id" value={u.id} />
                      <input name="password" placeholder="New password" className="a-input" />
                      <SubmitButton className="a-btn-ghost">Set</SubmitButton>
                    </ActionForm>
                  </details>
                  <form action={toggleUser}>
                    <input type="hidden" name="id" value={u.id} />
                    <button className={`a-btn-ghost ${u.isActive ? "text-red-600" : ""}`}>{u.isActive ? "Disable" : "Enable"}</button>
                  </form>
                </>
              )}
            </div>
          ))}
        </section>
      )}
    </>
  );
}
