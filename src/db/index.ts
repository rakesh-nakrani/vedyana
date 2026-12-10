import "server-only";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "./schema";

/**
 * One shared MySQL connection pool for the whole app.
 * Kept on globalThis so hot-reload in development does not open new pools.
 */
const globalForDb = globalThis as unknown as { __vedyanaPool?: mysql.Pool };

function createPool() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Copy .env.example to .env and fill in your MySQL details.",
    );
  }
  return mysql.createPool({
    uri: url,
    connectionLimit: Number(process.env.DB_POOL_SIZE || 8),
    waitForConnections: true,
    enableKeepAlive: true,
    timezone: "Z",
    dateStrings: false,
  });
}

export const pool = globalForDb.__vedyanaPool ?? createPool();
if (process.env.NODE_ENV !== "production") globalForDb.__vedyanaPool = pool;

export const db = drizzle(pool, { schema, mode: "default" });
export { schema };
