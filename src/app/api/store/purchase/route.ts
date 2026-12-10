import crypto from "crypto";
import { z } from "zod";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { storeItems, storeOrders, transactions } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

const purchaseSchema = z.object({
  itemId: z.coerce.number().int().positive(),
  paymentMethod: z.string().trim().max(50).optional(),
});

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return Response.json(
        { error: "Inicia sesión o crea una cuenta para comprar archivos de la tienda." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = purchaseSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: "Producto inválido." }, { status: 400 });
    }

    const found = await db
      .select()
      .from(storeItems)
      .where(
        and(eq(storeItems.id, parsed.data.itemId), eq(storeItems.isActive, true))
      )
      .limit(1);

    if (found.length === 0) {
      return Response.json(
        { error: "El archivo solicitado no está disponible." },
        { status: 404 }
      );
    }

    const item = found[0];

    const existing = await db
      .select({ id: storeOrders.id })
      .from(storeOrders)
      .where(
        and(eq(storeOrders.userId, user.id), eq(storeOrders.itemId, item.id))
      )
      .limit(1);

    if (existing.length > 0) {
      return Response.json({
        ok: true,
        alreadyOwned: true,
        downloadUrl: item.downloadUrl,
        message: "Ya adquiriste este archivo anteriormente. Tu descarga está lista.",
      });
    }

    const ref = `STR-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

    await db.transaction(async (tx) => {
      await tx.insert(storeOrders).values({
        userId: user.id,
        itemId: item.id,
        itemTitle: item.title,
        amountCents: item.priceCents,
        paymentMethod: parsed.data.paymentMethod?.trim() || "demo",
        status: "paid",
      });

      await tx.insert(transactions).values({
        userId: user.id,
        kind: "store",
        amountCents: item.priceCents,
        creditsAdded: 0,
        description: `Compra en Tienda: ${item.title}`,
        paymentMethod: parsed.data.paymentMethod?.trim() || "demo",
        referenceCode: ref,
        status: "completed",
      });

      await tx
        .update(storeItems)
        .set({ salesCount: sql`${storeItems.salesCount} + 1` })
        .where(eq(storeItems.id, item.id));
    });

    return Response.json(
      {
        ok: true,
        alreadyOwned: false,
        referenceCode: ref,
        downloadUrl: item.downloadUrl,
        message: `¡Compra completada! "${item.title}" ya está disponible para descargar en tu cuenta.`,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Error comprando en tienda:", err);
    return Response.json(
      { error: "No se pudo completar la compra." },
      { status: 500 }
    );
  }
}
