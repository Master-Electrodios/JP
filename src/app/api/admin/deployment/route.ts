import { access, constants } from "node:fs/promises";
import path from "node:path";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { siteOrigin } from "@/lib/site-origin";
import { uploadsDirectory } from "@/lib/uploads";

export const dynamic = "force-dynamic";
export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;
  const info = await db.execute<{ version: string; dedicated: boolean; journal: boolean }>(sql`select split_part(current_setting('server_version'), ' ', 1) as version, current_database()='juegospirata' and current_user='jp_app' as dedicated, to_regclass('jp_migrations.history') is not null as journal`);
  const writable = await access(uploadsDirectory(), constants.W_OK).then(() => true, () => false);
  const hasArchive = process.env.APP_ENV !== 'production' && await access(path.join(process.cwd(), 'artifacts/juegospirata-coolify.zip'), constants.R_OK).then(() => true, () => false);
  return Response.json({ site: siteOrigin(), production: process.env.APP_ENV === 'production', db: info.rows[0], writable, hasArchive, checkedAt: new Date().toISOString() }, { headers: { 'Cache-Control': 'private, no-store' } });
}
