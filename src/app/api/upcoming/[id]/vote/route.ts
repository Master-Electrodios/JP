import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { upcomingItems } from "@/db/schema";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const itemId = Number(id);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      return Response.json({ error: "ID inválido" }, { status: 400 });
    }

    const updated = await db
      .update(upcomingItems)
      .set({ votesCount: sql`${upcomingItems.votesCount} + 1` })
      .where(eq(upcomingItems.id, itemId))
      .returning({ id: upcomingItems.id, votesCount: upcomingItems.votesCount });

    if (updated.length === 0) {
      return Response.json({ error: "Elemento no encontrado" }, { status: 404 });
    }

    return Response.json({ item: updated[0] });
  } catch (err) {
    console.error("Error votando item:", err);
    return Response.json({ error: "No se pudo registrar el voto." }, { status: 500 });
  }
}
