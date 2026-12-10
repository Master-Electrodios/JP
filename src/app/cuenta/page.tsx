import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { downloadLogs, storeOrders, transactions } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";
import { AccountClient } from "@/components/AccountClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Mi Cuenta y Actividad",
};

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const [user, settings, sp] = await Promise.all([
    getCurrentUser(),
    getSiteSettings(),
    searchParams,
  ]);

  let downloads: Array<{
    id: number;
    postTitle: string;
    postSlug: string;
    hostName: string;
    tier: string;
    creditSpent: number;
    createdAt: string;
  }> = [];

  let txns: Array<{
    id: number;
    kind: string;
    plan: string | null;
    amountCents: number;
    creditsAdded: number;
    description: string;
    referenceCode: string | null;
    status: string;
    createdAt: string;
  }> = [];

  let orders: Array<{
    id: number;
    itemId: number;
    itemTitle: string;
    amountCents: number;
    status: string;
    createdAt: string;
  }> = [];

  if (user) {
    const [dRows, tRows, oRows] = await Promise.all([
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

    downloads = dRows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
    txns = tRows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
    orders = oRows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <AccountClient
        initialUser={user}
        downloads={downloads}
        transactions={txns}
        orders={orders}
        nextPath={sp.next}
        creditsPerDollar={settings.creditsPerDollar}
      />
    </div>
  );
}
