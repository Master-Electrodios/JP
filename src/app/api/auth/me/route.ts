import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { downloadLogs, storeOrders, transactions } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ user: null });
  }

  const { searchParams } = new URL(request.url);
  if (searchParams.get("full") !== "1") {
    return Response.json({ user });
  }

  const [downloads, txns, orders] = await Promise.all([
    db
      .select()
      .from(downloadLogs)
      .where(eq(downloadLogs.userId, user.id))
      .orderBy(desc(downloadLogs.createdAt))
      .limit(50),
    db
      .select()
      .from(transactions)
      .where(eq(transactions.userId, user.id))
      .orderBy(desc(transactions.createdAt))
      .limit(50),
    db
      .select()
      .from(storeOrders)
      .where(eq(storeOrders.userId, user.id))
      .orderBy(desc(storeOrders.createdAt))
      .limit(50),
  ]);

  return Response.json({
    user,
    downloads: downloads.map((d) => ({
      ...d,
      createdAt: d.createdAt.toISOString(),
    })),
    transactions: txns.map((t) => ({
      ...t,
      createdAt: t.createdAt.toISOString(),
    })),
    orders: orders.map((o) => ({
      ...o,
      createdAt: o.createdAt.toISOString(),
    })),
  });
}
