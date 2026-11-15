import "server-only";

import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "@/db/schema";

let pool: Pool | null = null;
let database: ReturnType<typeof drizzle> | null = null;

export function getDb() {
  if (!database) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL is not set. Create .env from .env.example and point it at a PostgreSQL database.");
    }
    pool = new Pool({ connectionString });
    database = drizzle(pool, { schema });
  }
  return database;
}

export function getPool() {
  if (!pool) {
    getDb();
  }
  if (!pool) {
    throw new Error("The PostgreSQL connection pool was not initialized.");
  }
  return pool;
}

export async function closeDb() {
  if (pool) {
    await pool.end();
    pool = null;
    database = null;
  }
}
