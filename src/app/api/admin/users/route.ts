import { z } from "zod";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { transactions, users } from "@/db/schema";
import { hashPassword, requireAdmin, toSafeUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const patchUserSchema = z.object({
  id: z.coerce.number().int().positive(),
  role: z.enum(["visitor", "donor", "vip", "admin"]).optional(),
  downloadCredits: z.coerce.number().int().min(0).max(999999).optional(),
  addCredits: z.coerce.number().int().min(-10000).max(100000).optional(),
  vipPlan: z.enum(["none", "monthly", "yearly", "lifetime"]).optional(),
  newPassword: z.string().min(6).max(120).optional(),
});

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const [allUsers, recentTxns] = await Promise.all([
    db.select().from(users).orderBy(desc(users.createdAt)),
    db
      .select({
        txn: transactions,
        username: users.username,
      })
      .from(transactions)
      .innerJoin(users, eq(transactions.userId, users.id))
      .orderBy(desc(transactions.createdAt))
      .limit(50),
  ]);

  return Response.json({
    users: allUsers.map((u) => toSafeUser(u)),
    transactions: recentTxns.map(({ txn, username }) => ({
      ...txn,
      username,
      createdAt: txn.createdAt.toISOString(),
    })),
  });
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = patchUserSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const existingRows = await db
      .select()
      .from(users)
      .where(eq(users.id, d.id))
      .limit(1);

    if (existingRows.length === 0) {
      return Response.json({ error: "Usuario no encontrado" }, { status: 404 });
    }

    const current = existingRows[0];
    // Prevent admin from demoting themselves accidentally
    const nextRole =
      current.id === auth.user.id && d.role && d.role !== "admin"
        ? "admin"
        : d.role ?? current.role;

    let nextCredits =
      d.downloadCredits !== undefined ? d.downloadCredits : current.downloadCredits;
    if (d.addCredits) {
      nextCredits = Math.max(0, nextCredits + d.addCredits);
    }

    let nextPlan = current.vipPlan;
    let nextExp = current.vipExpiresAt;
    if (d.vipPlan !== undefined) {
      if (d.vipPlan === "none") {
        nextPlan = null;
        nextExp = null;
      } else if (d.vipPlan === "monthly") {
        nextPlan = "monthly";
        nextExp = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      } else if (d.vipPlan === "yearly") {
        nextPlan = "yearly";
        nextExp = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
      } else if (d.vipPlan === "lifetime") {
        nextPlan = "lifetime";
        nextExp = null;
      }
    }

    const passwordHash = d.newPassword
      ? await hashPassword(d.newPassword)
      : current.passwordHash;

    const [updated] = await db
      .update(users)
      .set({
        role: nextRole,
        downloadCredits: nextCredits,
        vipPlan: nextPlan,
        vipExpiresAt: nextExp,
        passwordHash,
        updatedAt: new Date(),
      })
      .where(eq(users.id, d.id))
      .returning();

    if (d.addCredits && d.addCredits !== 0) {
      await db.insert(transactions).values({
        userId: d.id,
        kind: "admin_grant",
        amountCents: 0,
        creditsAdded: d.addCredits,
        description: `Ajuste manual del administrador (${d.addCredits > 0 ? "+" : ""}${d.addCredits} créditos)`,
        paymentMethod: "admin",
        status: "completed",
      });
    }

    return Response.json({ ok: true, user: toSafeUser(updated) });
  } catch (err) {
    console.error("Error actualizando usuario:", err);
    return Response.json(
      { error: "No se pudo actualizar el usuario." },
      { status: 500 }
    );
  }
}
