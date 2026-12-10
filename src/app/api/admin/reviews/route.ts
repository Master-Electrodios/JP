import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { posts, reviews } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const rows = await db
    .select({
      review: reviews,
      postTitle: posts.title,
      postSlug: posts.slug,
    })
    .from(reviews)
    .innerJoin(posts, eq(reviews.postId, posts.id))
    .orderBy(desc(reviews.createdAt))
    .limit(100);

  return Response.json({
    reviews: rows.map(({ review, postTitle, postSlug }) => ({
      ...review,
      postTitle,
      postSlug,
      createdAt: review.createdAt.toISOString(),
    })),
  });
}

export async function DELETE(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return Response.json({ error: "ID inválido" }, { status: 400 });
  }

  await db.delete(reviews).where(eq(reviews.id, id));
  return Response.json({ ok: true });
}
