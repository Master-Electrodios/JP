import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

// pg connects lazily: compiling the UI never requires the production URL or DB.
// The container entrypoint validates the real URL/role/database before serving.
const globals = globalThis as typeof globalThis & { __jpPool?: Pool };
const requested = Number(process.env.DB_POOL_MAX || 4);
export const pool = globals.__jpPool ??= new Pool({
  connectionString: process.env.DATABASE_URL,
  max: Number.isInteger(requested) ? Math.max(1, Math.min(8, requested)) : 4,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 4_000,
  statement_timeout: 20_000,
  application_name: "juegospirata-web",
});
if (pool.listenerCount("error") === 0) pool.on("error", () => console.error("PostgreSQL: conexión inactiva interrumpida."));
export const db = drizzle(pool, { schema });
