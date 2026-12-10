"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { adminUsers } from "@/db/schema";
import { startSession, verifyPassword } from "@/lib/auth";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export async function login(_prev: { error?: string } | undefined, fd: FormData) {
  const ip = await clientIp();
  if (!(await rateLimit(`login:${ip}`, 10, 900))) return { error: "Too many attempts. Please wait 15 minutes." };
  const email = String(fd.get("email") || "").trim().toLowerCase();
  const password = String(fd.get("password") || "");
  const u = (await db.select().from(adminUsers).where(eq(adminUsers.email, email)).limit(1))[0];
  if (!u || !u.isActive || !(await verifyPassword(password, u.passwordHash))) return { error: "Wrong email or password" };
  await db.update(adminUsers).set({ lastLoginAt: new Date() }).where(eq(adminUsers.id, u.id));
  await startSession({ id: u.id, name: u.name, email: u.email, role: u.role });
  redirect("/admin");
}
