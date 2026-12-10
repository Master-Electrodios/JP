import crypto from "crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";

export const SESSION_COOKIE_NAME = "jp_session";
const SESSION_TTL_DAYS = 14;

export interface SafeUser {
  id: number;
  username: string;
  email: string;
  role: "visitor" | "donor" | "vip" | "admin";
  downloadCredits: number;
  totalDonatedCents: number;
  vipPlan: string | null;
  vipExpiresAt: string | null;
  isVipActive: boolean;
  createdAt: string;
}

export function isVipActive(user: {
  role: string;
  vipPlan: string | null;
  vipExpiresAt: Date | string | null;
}): boolean {
  if (user.role === "admin") return true;
  if (user.role !== "vip") return false;
  if (user.vipPlan === "lifetime") return true;
  if (!user.vipExpiresAt) return false;
  const exp =
    typeof user.vipExpiresAt === "string"
      ? new Date(user.vipExpiresAt)
      : user.vipExpiresAt;
  return exp.getTime() > Date.now();
}

export function toSafeUser(row: typeof users.$inferSelect): SafeUser {
  const role = (
    ["visitor", "donor", "vip", "admin"].includes(row.role) ? row.role : "visitor"
  ) as SafeUser["role"];
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    role,
    downloadCredits: row.downloadCredits,
    totalDonatedCents: row.totalDonatedCents,
    vipPlan: row.vipPlan ?? null,
    vipExpiresAt: row.vipExpiresAt ? row.vipExpiresAt.toISOString() : null,
    isVipActive: isVipActive(row),
    createdAt: row.createdAt.toISOString(),
  };
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export async function createSession(
  userId: number,
  request?: Request
): Promise<string> {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);

  await db.insert(sessions).values({
    userId,
    tokenHash,
    expiresAt,
  });

  const isHttps =
    process.env.APP_ENV === "production" ||
    request?.headers.get("x-forwarded-proto") === "https" ||
    request?.url.startsWith("https://") ||
    false;

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
    secure: isHttps,
  });

  return rawToken;
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    const tokenHash = hashToken(rawToken);
    await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentUser(): Promise<SafeUser | null> {
  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!rawToken) return null;

    const tokenHash = hashToken(rawToken);
    const now = new Date();

    const rows = await db
      .select({
        user: users,
      })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, now)))
      .limit(1);

    if (rows.length === 0) return null;
    return toSafeUser(rows[0].user);
  } catch {
    return null;
  }
}

export async function requireAdmin(): Promise<
  | { ok: true; user: SafeUser }
  | { ok: false; response: Response }
> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      response: Response.json({ error: "No autenticado" }, { status: 401 }),
    };
  }
  if (user.role !== "admin") {
    return {
      ok: false,
      response: Response.json({ error: "Acceso denegado" }, { status: 403 }),
    };
  }
  return { ok: true, user };
}
