import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { posts } from "@/db/schema";
import { getPublicPostBySlug } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const post = await getPublicPostBySlug(slug);
    if (!post) {
      return Response.json(
        { error: "Publicación no encontrada." },
        { status: 404 }
      );
    }

    await db
      .update(posts)
      .set({ viewsCount: sql`${posts.viewsCount} + 1` })
      .where(eq(posts.id, post.id));

    return Response.json({ post });
  } catch (err) {
    console.error("Error obteniendo post:", err);
    return Response.json(
      { error: "Error al cargar la publicación." },
      { status: 500 }
    );
  }
}
