import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { transactions, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { reviewPayment } from "@/lib/manual-payments";

export const dynamic = "force-dynamic";
export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;
  const rows = await db.select({ id: transactions.id, username: users.username, description: transactions.description, amountCents: transactions.amountCents, reference: transactions.referenceCode, createdAt: transactions.createdAt }).from(transactions).innerJoin(users, eq(transactions.userId, users.id)).where(eq(transactions.status, "pending")).orderBy(desc(transactions.createdAt));
  return Response.json({ requests: rows }, { headers: { "Cache-Control": "private, no-store" } });
}
export function PATCH(request: Request) { return reviewPayment(request); }
