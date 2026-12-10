import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  cheats,
  contactMessages,
  posts,
  reports,
  reviews,
  storeItems,
  transactions,
  upcomingItems,
  users,
} from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const [
      postStats,
      userStats,
      openReportsCount,
      unreadMessagesCount,
      cheatsCount,
      upcomingCount,
      storeCount,
      reviewsCount,
      recentReports,
      recentMessages,
      recentTxns,
    ] = await Promise.all([
      db
        .select({
          total: sql<number>`COUNT(*)::int`,
          downloads: sql<number>`COALESCE(SUM(${posts.downloadsCount}), 0)::int`,
        })
        .from(posts),
      db
        .select({
          total: sql<number>`COUNT(*)::int`,
          vips: sql<number>`COUNT(*) FILTER (WHERE ${users.role} = 'vip')::int`,
          donors: sql<number>`COUNT(*) FILTER (WHERE ${users.role} = 'donor')::int`,
        })
        .from(users),
      db
        .select({ count: sql<number>`COUNT(*)::int` })
        .from(reports)
        .where(eq(reports.status, "open")),
      db
        .select({ count: sql<number>`COUNT(*)::int` })
        .from(contactMessages)
        .where(eq(contactMessages.status, "unread")),
      db.select({ count: sql<number>`COUNT(*)::int` }).from(cheats),
      db.select({ count: sql<number>`COUNT(*)::int` }).from(upcomingItems),
      db.select({ count: sql<number>`COUNT(*)::int` }).from(storeItems),
      db.select({ count: sql<number>`COUNT(*)::int` }).from(reviews),
      db.select().from(reports).orderBy(desc(reports.createdAt)).limit(5),
      db
        .select()
        .from(contactMessages)
        .orderBy(desc(contactMessages.createdAt))
        .limit(5),
      db
        .select({
          txn: transactions,
          username: users.username,
        })
        .from(transactions)
        .innerJoin(users, eq(transactions.userId, users.id))
        .orderBy(desc(transactions.createdAt))
        .limit(8),
    ]);

    return Response.json({
      stats: {
        totalPosts: Number(postStats[0]?.total ?? 0),
        totalDownloads: Number(postStats[0]?.downloads ?? 0),
        totalUsers: Number(userStats[0]?.total ?? 0),
        vipUsers: Number(userStats[0]?.vips ?? 0),
        donorUsers: Number(userStats[0]?.donors ?? 0),
        openReports: Number(openReportsCount[0]?.count ?? 0),
        unreadMessages: Number(unreadMessagesCount[0]?.count ?? 0),
        totalCheats: Number(cheatsCount[0]?.count ?? 0),
        totalUpcoming: Number(upcomingCount[0]?.count ?? 0),
        totalStoreItems: Number(storeCount[0]?.count ?? 0),
        totalReviews: Number(reviewsCount[0]?.count ?? 0),
      },
      recentReports: recentReports.map((r) => ({
        ...r,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
      })),
      recentMessages: recentMessages.map((m) => ({
        ...m,
        createdAt: m.createdAt.toISOString(),
      })),
      recentTransactions: recentTxns.map(({ txn, username }) => ({
        ...txn,
        username,
        createdAt: txn.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    console.error("Error en admin overview:", err);
    return Response.json({ error: "Error cargando resumen." }, { status: 500 });
  }
}
