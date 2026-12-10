import "dotenv/config";
import { defineConfig } from "drizzle-kit";

const url = process.env.DATABASE_URL;
// Schema push is only for the disposable local preview database, never a VPS.
if (process.argv.includes("push")) {
  const target = url ? new URL(url) : null;
  if (!target || !["127.0.0.1", "localhost", "[::1]"].includes(target.hostname) || target.pathname !== "/app_db" || process.env.APP_ENV === "production") {
    throw new Error("push solo está permitido en app_db local. En producción usa las migraciones versionadas.");
  }
}
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  migrations: { schema: "jp_migrations", table: "history" },
  ...(url ? { dbCredentials: { url } } : {}),
  strict: true,
});
