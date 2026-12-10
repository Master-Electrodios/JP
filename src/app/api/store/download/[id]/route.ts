import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { storeItems, storeOrders } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { isSafeUrl } from "@/lib/utils";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return Response.json({ error: "No autenticado." }, { status: 401 });
    }

    const { id } = await context.params;
    const itemId = Number(id);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      return Response.json({ error: "ID inválido." }, { status: 400 });
    }

    const found = await db
      .select()
      .from(storeItems)
      .where(eq(storeItems.id, itemId))
      .limit(1);

    if (found.length === 0) {
      return Response.json({ error: "Archivo no encontrado." }, { status: 404 });
    }

    const item = found[0];

    if (user.role !== "admin") {
      const owned = await db
        .select({ id: storeOrders.id })
        .from(storeOrders)
        .where(
          and(eq(storeOrders.userId, user.id), eq(storeOrders.itemId, item.id), eq(storeOrders.status, "paid"))
        )
        .limit(1);

      if (owned.length === 0) {
        return Response.json(
          { error: "Debes adquirir este archivo para poder descargarlo." },
          { status: 403 }
        );
      }
    }

    if (!isSafeUrl(item.downloadUrl)) {
      return Response.json({ error: "URL de descarga inválida." }, { status: 400 });
    }

    return Response.json({
      url: item.downloadUrl,
      title: item.title,
    });
  } catch (err) {
    console.error("Error descargando item de tienda:", err);
    return Response.json(
      { error: "No se pudo obtener el enlace de descarga." },
      { status: 500 }
    );
  }
}
