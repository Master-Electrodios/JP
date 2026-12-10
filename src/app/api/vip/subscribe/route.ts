import crypto from "crypto";
import { z } from "zod";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { transactions, users } from "@/db/schema";
import { getCurrentUser, toSafeUser } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";

const subscribeSchema = z.object({
  plan: z.enum(["monthly", "yearly", "lifetime"]),
  paymentMethod: z.string().trim().max(50).optional(),
});

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return Response.json(
        { error: "Debes iniciar sesión o crear una cuenta para suscribirte a VIP." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = subscribeSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: "Plan VIP inválido." }, { status: 400 });
    }

    const settings = await getSiteSettings();
    const { plan } = parsed.data;

    let priceUsd = settings.monthlyPriceUsd;
    let label = "Suscripción VIP Mensual (30 días)";
    let vipExpiresAt: Date | null = null;

    const now = Date.now();
    const baseTime =
      user.vipExpiresAt && new Date(user.vipExpiresAt).getTime() > now
        ? new Date(user.vipExpiresAt).getTime()
        : now;

    if (plan === "monthly") {
      priceUsd = settings.monthlyPriceUsd;
      label = "Suscripción VIP Mensual (Descargas ilimitadas - 30 días)";
      vipExpiresAt = new Date(baseTime + 30 * 24 * 60 * 60 * 1000);
    } else if (plan === "yearly") {
      priceUsd = settings.yearlyPriceUsd;
      label = "Suscripción VIP Anual (Descargas ilimitadas - 365 días)";
      vipExpiresAt = new Date(baseTime + 365 * 24 * 60 * 60 * 1000);
    } else {
      priceUsd = settings.lifetimePriceUsd;
      label = "Suscripción VIP De por Vida (Descargas ilimitadas)";
      vipExpiresAt = null;
    }

    const amountCents = Math.round(Number(priceUsd) * 100);
    const nextRole = user.role === "admin" ? "admin" : "vip";
    const ref = `VIP-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

    const [updatedUser] = await db.transaction(async (tx) => {
      const updated = await tx
        .update(users)
        .set({
          role: nextRole,
          vipPlan: plan,
          vipExpiresAt,
          totalDonatedCents: sql`${users.totalDonatedCents} + ${amountCents}`,
          updatedAt: new Date(),
        })
        .where(eq(users.id, user.id))
        .returning();

      await tx.insert(transactions).values({
        userId: user.id,
        kind: "subscription",
        plan,
        amountCents,
        creditsAdded: 0,
        description: label,
        paymentMethod: parsed.data.paymentMethod?.trim() || "demo",
        referenceCode: ref,
        status: "completed",
      });

      return updated;
    });

    return Response.json({
      ok: true,
      referenceCode: ref,
      user: toSafeUser(updatedUser),
      message: `¡Bienvenido a VIP! Tu plan ${
        plan === "monthly" ? "Mensual" : plan === "yearly" ? "Anual" : "De por Vida"
      } ya está activo con descargas directas ilimitadas.`,
    });
  } catch (err) {
    console.error("Error activando suscripción VIP:", err);
    return Response.json(
      { error: "No se pudo activar la suscripción." },
      { status: 500 }
    );
  }
}
