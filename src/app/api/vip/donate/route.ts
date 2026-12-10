import crypto from "crypto";
import { z } from "zod";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { transactions, users } from "@/db/schema";
import { getCurrentUser, toSafeUser } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";

const donateSchema = z.object({
  amountUsd: z.coerce
    .number()
    .int("La donación debe ser un monto entero en dólares (mínimo $1 USD)")
    .min(1, "La donación mínima es $1 USD")
    .max(500, "El máximo por operación es $500 USD"),
  paymentMethod: z.string().trim().max(50).optional(),
  referenceCode: z.string().trim().max(100).optional(),
});

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return Response.json(
        { error: "Debes iniciar sesión o crear una cuenta para registrar una donación." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = donateSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || "Monto inválido." },
        { status: 400 }
      );
    }

    const settings = await getSiteSettings();
    const creditsPerDollar = Math.max(1, Number(settings.creditsPerDollar) || 10);
    const amountUsd = parsed.data.amountUsd;
    const amountCents = amountUsd * 100;
    const creditsAdded = amountUsd * creditsPerDollar;
    const nextRole = user.role === "visitor" ? "donor" : user.role;
    const ref =
      parsed.data.referenceCode?.trim() ||
      `DON-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

    const [updatedUser] = await db.transaction(async (tx) => {
      const updated = await tx
        .update(users)
        .set({
          role: nextRole,
          downloadCredits: sql`${users.downloadCredits} + ${creditsAdded}`,
          totalDonatedCents: sql`${users.totalDonatedCents} + ${amountCents}`,
          updatedAt: new Date(),
        })
        .where(eq(users.id, user.id))
        .returning();

      await tx.insert(transactions).values({
        userId: user.id,
        kind: "donation",
        amountCents,
        creditsAdded,
        description: `Donación de $${amountUsd}.00 USD (+${creditsAdded} descargas directas)`,
        paymentMethod: parsed.data.paymentMethod?.trim() || "demo",
        referenceCode: ref,
        status: "completed",
      });

      return updated;
    });

    return Response.json({
      ok: true,
      creditsAdded,
      referenceCode: ref,
      user: toSafeUser(updatedUser),
      message: `¡Gracias por tu apoyo! Se acreditaron +${creditsAdded} descargas directas en tu cuenta.`,
    });
  } catch (err) {
    console.error("Error en donación:", err);
    return Response.json(
      { error: "No se pudo procesar la donación." },
      { status: 500 }
    );
  }
}
