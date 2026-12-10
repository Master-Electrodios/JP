import { asc, desc, eq } from "drizzle-orm";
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

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const [allPosts, allLinks] = await Promise.all([
    db.select().from(posts).orderBy(desc(posts.createdAt), desc(posts.id)),
    db
      .select()
      .from(downloadLinks)
      .orderBy(asc(downloadLinks.sortOrder), asc(downloadLinks.id)),
  ]);

  const linksByPost = new Map<number, typeof allLinks>();
  for (const l of allLinks) {
    const arr = linksByPost.get(l.postId) ?? [];
    arr.push(l);
    linksByPost.set(l.postId, arr);
  }

  return Response.json({
    posts: allPosts.map((p) => ({
      ...p,
      secondaryCategories: sortCategoriesAlphabetically(
        p.secondaryCategories ?? [],
        p.primaryCategory
      ),
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
      links: linksByPost.get(p.id) ?? [],
    })),
  });
}

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = adminPostSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const baseSlug = slugify(d.slug || d.title) || `publicacion-${Date.now()}`;
    const existing = await db
      .select({ id: posts.id })
      .from(posts)
      .where(eq(posts.slug, baseSlug))
      .limit(1);

    const finalSlug =
      existing.length > 0 ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;

    const primaryCategory = normalizePrimaryCategory(d.primaryCategory);
    const secondaryCategories = sortCategoriesAlphabetically(
      d.secondaryCategories,
      primaryCategory
    );
    const gallery = d.gallery.filter((g) => isSafeUrl(g));

    const created = await db.transaction(async (tx) => {
      const [row] = await tx
        .insert(posts)
        .values({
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
        })
        .returning();

      if (d.links.length > 0) {
        await tx.insert(downloadLinks).values(
          d.links.map((link, idx) => ({
            postId: row.id,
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

    return Response.json({ ok: true, post: created }, { status: 201 });
  } catch (err) {
    console.error("Error creando publicación:", err);
    return Response.json(
      { error: "No se pudo crear la publicación." },
      { status: 500 }
    );
  }
}
