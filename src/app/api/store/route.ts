import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { storeOrders } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getPublicStoreItems } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [items, user] = await Promise.all([
      getPublicStoreItems(),
      getCurrentUser(),
    ]);

    let ownedItemIds: number[] = [];
    if (user) {
      const orders = await db
        .select({ itemId: storeOrders.itemId })
        .from(storeOrders)
        .where(and(eq(storeOrders.userId, user.id), eq(storeOrders.status, "paid")));
      ownedItemIds = Array.from(new Set(orders.map((o) => o.itemId)));
    }

    return Response.json({ items, ownedItemIds });
  } catch (err) {
    console.error("Error listando tienda:", err);
    return Response.json(
      { error: "No se pudo cargar la tienda." },
      { status: 500 }
    );
  }
}
