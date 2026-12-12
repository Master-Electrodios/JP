import { access, constants, mkdir } from "node:fs/promises";
import path from "node:path";
import bcrypt from "bcryptjs";
import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { initialPages, starterGame } from "@/db/initial-content";
import { DEFAULT_SITE_SETTINGS } from "@/lib/constants";
import { uploadsDirectory } from "@/lib/uploads";

// Only this explicit deployment target may be migrated. Never infer a DB from
// another site's credentials or try to adopt tables managed with schema push.
class SetupError extends Error {}
const migrationsFolder = path.join(process.cwd(), "drizzle");
let stage = "configuración";
async function connect() {
  for (let i = 1; i <= 6; i++) {
    try { return await db.$client.connect(); } catch {
      if (i < 6) { console.log(`Esperando a PostgreSQL (${i}/6)…`); await new Promise(r => setTimeout(r, 2000)); }
    }
  }
  throw new SetupError("No se pudo conectar: revisa la red privada, el hostname interno y las credenciales en Coolify.");
}
async function bootstrap() {
  const addr = URL.canParse(process.env.DATABASE_URL || "") ? new URL(process.env.DATABASE_URL!) : null;
  if (!addr || !["postgresql:", "postgres:"].includes(addr.protocol) || addr.pathname !== "/juegospirata" || addr.username !== "jp_app" || !addr.password) {
    throw new SetupError("DATABASE_URL debe identificar al rol jp_app y la base exclusiva juegospirata; no uses la URL completa de otra web.");
  }
  const origin = new URL(process.env.SITE_URL || "https://juegospirata.com");
  if (origin.protocol !== "https:" || origin.username || origin.password || origin.pathname !== "/" || origin.search || origin.hash) throw new SetupError("SITE_URL debe ser un origen HTTPS, sin credenciales ni ruta.");
  stage = "permisos del volumen de subidas";
  await mkdir(uploadsDirectory(), { recursive: true });
  await access(uploadsDirectory(), constants.R_OK | constants.W_OK | constants.X_OK);
  stage = "conexión a PostgreSQL";
  const client = await connect();
  // Use one pinned connection so the session lock covers migration + bootstrap,
  // even when two revisions start simultaneously. Closing releases the lock.
  const session = drizzle(client, { schema });
  try {
    stage = "comprobación de identidad";
    // JP_DEDICATED_DB=1 solo se usa cuando la base es un contenedor exclusivo
    // de este proyecto (docker-compose.yml). Ahí jp_app es el dueño total de
    // su propia base, así que se acepta; en cualquier otro caso se exige un
    // rol sin privilegios administrativos.
    const dedicated = process.env.JP_DEDICATED_DB === "1";
    const identity = await session.execute<{ safe: boolean }>(sql`
      select current_database() = 'juegospirata' and current_user = 'jp_app'
        and pg_get_userbyid(d.datdba) = current_user
        and (${dedicated} or not (r.rolsuper or r.rolcreaterole or r.rolcreatedb or r.rolreplication or r.rolbypassrls))
        as safe from pg_roles r, pg_database d
      where r.rolname = current_user and d.datname = current_database()`);
    if (!identity.rows[0]?.safe) throw new SetupError("Base o permisos incorrectos: usa la base y el propietario dedicados, sin privilegios administrativos.");
    await session.execute(sql`select pg_advisory_lock(706890, 1001)`);
    await session.execute(sql`set search_path to public, pg_catalog`);
    const journal = await session.execute<{ found: boolean }>(sql`select to_regclass('jp_migrations.history') is not null as found`);
    const history = journal.rows[0].found ? (await session.execute<{ hash: string; created_at: string }>(sql`select hash, created_at from jp_migrations.history order by id`)).rows : [];
    if (!history.length) {
      const occupied = await session.execute<{ found: boolean }>(sql`select exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname not like 'pg_%' and n.nspname not in ('information_schema','jp_migrations') and c.relkind in ('r','p','v','m','S','f')) as found`);
      if (occupied.rows[0].found) throw new SetupError("La base contiene objetos sin historial de Juegos Pirata. No se ha modificado. Emplea una base vacía o restaura una copia compatible.");
    }
    const files = readMigrationFiles({ migrationsFolder });
    if (history.some((h, i) => !files[i] || h.hash !== files[i].hash || Number(h.created_at) !== files[i].folderMillis)) {
      throw new SetupError("El historial no corresponde a esta versión. Revisa la etiqueta de imagen y el backup antes de continuar.");
    }
    const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD || "";
    const hasAdmin = history.length ? (await session.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.role, "admin")).limit(1)).length > 0 : false;
    if (!hasAdmin && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 180 || password.length < 16 || Buffer.byteLength(password) > 72)) {
      throw new SetupError("Primera instalación: configura ADMIN_EMAIL y una ADMIN_PASSWORD única (16 caracteres como mínimo, 72 bytes como máximo). No hay clave predeterminada.");
    }
    stage = "migraciones";
    await migrate(session, { migrationsFolder, migrationsSchema: "jp_migrations", migrationsTable: "history" });
    stage = "inicialización";
    await session.transaction(async tx => {
      if (!hasAdmin) {
        // Never promote an existing visitor or reset an existing password.
        await tx.insert(schema.users).values({ username: "CapitanAdmin", email, role: "admin", passwordHash: await bcrypt.hash(password, 12) });
      }
      const init = await tx.insert(schema.siteSettings).values({ id: 1, data: { ...DEFAULT_SITE_SETTINGS, socialDiscord: "", socialTelegram: "", socialYoutube: "", socialTwitter: "" } }).onConflictDoNothing().returning({ id: schema.siteSettings.id });
      if (init.length) {
        await tx.insert(schema.staticPages).values(initialPages).onConflictDoNothing();
        await tx.insert(schema.posts).values(starterGame).onConflictDoNothing();
      }
    });
    console.log("Juegos Pirata: base verificada, migraciones al día y almacenamiento disponible.");
  } finally {
    client.release(true);
  }
}
bootstrap().catch((err: unknown) => {
  // Drizzle exceptions can include SQL parameters. Never log DSNs or PII.
  console.error(err instanceof SetupError ? err.message : `Arranque detenido en: ${stage}. Consulta DEPLOYMENT.md; no borres volúmenes.`);
  process.exitCode = 1;
}).finally(async () => { await db.$client.end(); });
