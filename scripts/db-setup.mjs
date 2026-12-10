/**
 * Database setup:  npm run db:setup
 *
 * 1. Creates / updates all tables (safe to run again — it only applies new migrations).
 * 2. On an empty database, adds the starting product, pages and settings.
 * 3. Creates the first admin account from ADMIN_EMAIL / ADMIN_PASSWORD if none exists.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import mysql from "mysql2/promise";
import { drizzle } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";
import bcrypt from "bcryptjs";
import * as seed from "./seed-content.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
try {
  process.loadEnvFile(path.join(root, ".env"));
} catch {
  /* .env is optional when variables come from the hosting panel */
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("✗ DATABASE_URL is not set. Copy .env.example to .env and fill it in.");
  process.exit(1);
}

async function ensureDatabase() {
  // Create the database itself if it does not exist yet (handy on XAMPP).
  const u = new URL(url);
  const name = u.pathname.replace(/^\//, "");
  if (!name) return;
  u.pathname = "/";
  try {
    const conn = await mysql.createConnection(u.toString());
    await conn.query(`CREATE DATABASE IF NOT EXISTS \`${name.replace(/`/g, "")}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    await conn.end();
  } catch {
    /* on shared hosting the user usually cannot create databases — that's fine */
  }
}

async function main() {
  await ensureDatabase();
  const conn = await mysql.createConnection({ uri: url, multipleStatements: true });
  const db = drizzle(conn);

  console.log("→ Applying database migrations…");
  await migrate(db, { migrationsFolder: path.join(root, "drizzle") });
  console.log("✓ Tables are up to date");

  const [[{ n: productCount }]] = await conn.query("SELECT COUNT(*) AS n FROM products");
  if (Number(productCount) === 0) {
    console.log("→ Adding starting content (product, pages)…");
    const p = seed.product;
    const [res] = await conn.query(
      `INSERT INTO products (slug, name, subtitle, category, short_description, description, highlights, ingredients, specs, how_to_use, precautions, faqs, hsn_code, gst_rate, seo_title, seo_description, is_active, sort)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,0)`,
      [
        p.slug, p.name, p.subtitle, p.category, p.shortDescription, p.description,
        JSON.stringify(p.highlights), p.ingredients, JSON.stringify(p.specs), JSON.stringify(p.howToUse),
        p.precautions, JSON.stringify(p.faqs), p.hsnCode, p.gstRate, p.seoTitle, p.seoDescription,
      ],
    );
    const productId = res.insertId;
    for (const [i, img] of seed.images.entries()) {
      await conn.query("INSERT INTO product_images (product_id, url, alt, sort) VALUES (?,?,?,?)", [productId, img.url, img.alt, i]);
    }
    for (const v of seed.variants) {
      await conn.query(
        "INSERT INTO variants (product_id, label, sku, price, mrp, stock, weight_grams, badge, is_default, is_active, sort) VALUES (?,?,?,?,?,?,?,?,?,1,?)",
        [productId, v.label, v.sku, v.price, v.mrp, v.stock, v.weightGrams, v.badge, v.isDefault ? 1 : 0, v.sort],
      );
    }
    console.log("✓ Product added");
  }

  for (const pg of seed.pages) {
    const [rows] = await conn.query("SELECT id FROM pages WHERE slug = ?", [pg.slug]);
    if (rows.length) continue;
    await conn.query("INSERT INTO pages (slug, kind, title, body, seo_description, is_published) VALUES (?,?,?,?,?,1)", [
      pg.slug, pg.kind, pg.title, pg.body, pg.seoDescription,
    ]);
    console.log(`✓ Page added: ${pg.title}`);
  }

  const [[{ n: adminCount }]] = await conn.query("SELECT COUNT(*) AS n FROM admin_users");
  if (Number(adminCount) === 0) {
    const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD || "";
    if (!email || password.length < 8 || password === "change-this-password") {
      console.warn("! No admin created: set ADMIN_EMAIL and a real ADMIN_PASSWORD (8+ characters) in .env, then run again.");
    } else {
      const hash = await bcrypt.hash(password, 11);
      await conn.query("INSERT INTO admin_users (name, email, password_hash, role, is_active) VALUES (?,?,?,?,1)", [
        "Owner", email, hash, "owner",
      ]);
      console.log(`✓ Admin account created: ${email}`);
    }
  }

  await conn.end();
  console.log("✓ Database ready");
}

main().catch((e) => {
  console.error("✗ Database setup failed:", e.message);
  process.exit(1);
});
