import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { posts, reviews } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

const reviewSchema = z.object({
  authorName: z
    .string()
    .trim()
    .min(2, "Ingresa tu nombre (mínimo 2 caracteres)")
    .max(80, "Nombre demasiado largo"),
  rating: z.coerce
    .number()
    .int()
    .min(1, "Selecciona una calificación entre 1 y 5")
    .max(5, "Selecciona una calificación entre 1 y 5"),
  comment: z
    .string()
    .trim()
    .min(4, "Escribe un comentario de al menos 4 caracteres")
    .max(1500, "El comentario es demasiado largo"),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const found = await db
      .select({ id: posts.id })
      .from(posts)
      .where(and(eq(posts.slug, slug), eq(posts.status, "published")))
      .limit(1);

    if (found.length === 0) {
      return Response.json(
        { error: "Publicación no encontrada." },
        { status: 404 }
      );
    }

    const body = await request.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const user = await getCurrentUser();

    const [created] = await db
      .insert(reviews)
      .values({
        postId: found[0].id,
        userId: user?.id ?? null,
        authorName: parsed.data.authorName,
        rating: parsed.data.rating,
        comment: parsed.data.comment,
      })
      .returning();

    return Response.json(
      {
        review: {
          id: created.id,
          authorName: created.authorName,
          rating: created.rating,
          comment: created.comment,
          createdAt: created.createdAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Error creando reseña:", err);
    return Response.json(
      { error: "No se pudo guardar tu opinión." },
      { status: 500 }
    );
  }
}
