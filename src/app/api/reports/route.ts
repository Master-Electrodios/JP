import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { downloadLinks, posts, reports } from "@/db/schema";

const reportSchema = z.object({
  postId: z.coerce.number().int().positive(),
  linkId: z.coerce.number().int().positive().optional().nullable(),
  reporterName: z.string().trim().max(100).optional(),
  reason: z.enum([
    "link_caido",
    "archivo_danado",
    "contrasena",
    "publicidad",
    "otro",
  ]),
  message: z
    .string()
    .trim()
    .min(5, "Describe brevemente el problema (mínimo 5 caracteres)")
    .max(1200),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = reportSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const foundPost = await db
      .select({ id: posts.id, title: posts.title, slug: posts.slug })
      .from(posts)
      .where(eq(posts.id, parsed.data.postId))
      .limit(1);

    if (foundPost.length === 0) {
      return Response.json(
        { error: "Publicación no encontrada." },
        { status: 404 }
      );
    }

    let hostLabel: string | null = null;
    let validLinkId: number | null = null;
    if (parsed.data.linkId) {
      const foundLink = await db
        .select({
          id: downloadLinks.id,
          hostName: downloadLinks.hostName,
          tier: downloadLinks.tier,
        })
        .from(downloadLinks)
        .where(eq(downloadLinks.id, parsed.data.linkId))
        .limit(1);
      if (foundLink.length > 0) {
        validLinkId = foundLink[0].id;
        hostLabel = `${foundLink[0].hostName} (${
          foundLink[0].tier === "premium" ? "VIP/Donador" : "Visitante"
        })`;
      }
    }

    await db.insert(reports).values({
      postId: foundPost[0].id,
      linkId: validLinkId,
      postTitle: foundPost[0].title,
      postSlug: foundPost[0].slug,
      hostLabel,
      reporterName: parsed.data.reporterName?.trim() || "Visitante",
      reason: parsed.data.reason,
      message: parsed.data.message,
      status: "open",
    });

    return Response.json(
      {
        ok: true,
        message:
          "Reporte enviado correctamente. Revisaremos el enlace o inconveniente a la brevedad.",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Error enviando reporte:", err);
    return Response.json(
      { error: "No se pudo enviar el reporte." },
      { status: 500 }
    );
  }
}
