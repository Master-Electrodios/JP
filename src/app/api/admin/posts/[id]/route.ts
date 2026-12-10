import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { downloadLinks, posts } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import {
  isSafeUrl,
  normalizePrimaryCategory,
  slugify,
  sortCategoriesAlphabetically,
} from "@/lib/utils";
import { adminPostSchema } from "@/lib/validators";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const postId = Number(id);
  if (!Number.isInteger(postId) || postId <= 0) {
    return Response.json({ error: "ID inválido" }, { status: 400 });
  }

  const found = await db.select().from(posts).where(eq(posts.id, postId)).limit(1);
  if (found.length === 0) {
    return Response.json({ error: "No encontrado" }, { status: 404 });
  }

  const links = await db
    .select()
    .from(downloadLinks)
    .where(eq(downloadLinks.postId, postId));

  return Response.json({ post: { ...found[0], links } });
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const postId = Number(id);
    if (!Number.isInteger(postId) || postId <= 0) {
      return Response.json({ error: "ID inválido" }, { status: 400 });
    }

    const body = await request.json();
    const parsed = adminPostSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const desiredSlug = slugify(d.slug || d.title) || `publicacion-${postId}`;
    const conflict = await db
      .select({ id: posts.id })
      .from(posts)
      .where(and(eq(posts.slug, desiredSlug), ne(posts.id, postId)))
      .limit(1);

    const finalSlug =
      conflict.length > 0 ? `${desiredSlug}-${postId}` : desiredSlug;

    const primaryCategory = normalizePrimaryCategory(d.primaryCategory);
    const secondaryCategories = sortCategoriesAlphabetically(
      d.secondaryCategories,
      primaryCategory
    );
    const gallery = d.gallery.filter((g) => isSafeUrl(g));

    const updated = await db.transaction(async (tx) => {
      const [row] = await tx
        .update(posts)
        .set({
          slug: finalSlug,
          title: d.title,
          section: d.section,
          platform: d.platform,
          coverUrl: d.coverUrl,
          primaryCategory,
          secondaryCategories,
          version: d.version,
          language: d.language,
          fileSize: d.fileSize,
          shortSummary:
            d.shortSummary || d.description.replace(/\s+/g, " ").slice(0, 180),
          description: d.description,
          requirements: d.requirements,
          gallery,
          trailerUrl: d.trailerUrl || null,
          gameplayUrl: d.gameplayUrl || null,
          downloadTutorialUrl: d.downloadTutorialUrl || null,
          downloadInstructions: d.downloadInstructions || null,
          installTutorialUrl: d.installTutorialUrl || null,
          installInstructions: d.installInstructions || null,
          browserGameUrl: d.browserGameUrl || null,
          featured: d.featured,
          status: d.status,
          updatedAt: new Date(),
        })
        .where(eq(posts.id, postId))
        .returning();

      if (!row) return null;

      await tx.delete(downloadLinks).where(eq(downloadLinks.postId, postId));
      if (d.links.length > 0) {
        await tx.insert(downloadLinks).values(
          d.links.map((link, idx) => ({
            postId,
            tier: link.tier,
            hostName: link.hostName,
            label: link.label || "",
            url: link.url,
            isActive: link.isActive ?? true,
            sortOrder: idx,
          }))
        );
      }

      return row;
    });

    if (!updated) {
      return Response.json(
        { error: "Publicación no encontrada." },
        { status: 404 }
      );
    }

    return Response.json({ ok: true, post: updated });
  } catch (err) {
    console.error("Error actualizando post:", err);
    return Response.json(
      { error: "No se pudo actualizar la publicación." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const postId = Number(id);
  if (!Number.isInteger(postId) || postId <= 0) {
    return Response.json({ error: "ID inválido" }, { status: 400 });
  }

  await db.delete(posts).where(eq(posts.id, postId));
  return Response.json({ ok: true });
}
