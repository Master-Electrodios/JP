import { and, eq, gte, gt, sql } from "drizzle-orm";
import { db } from "@/db";
import { downloadLinks, downloadLogs, posts, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { isSafeUrl } from "@/lib/utils";

export async function POST(
  _request: Request,
  context: { params: Promise<{ linkId: string }> }
) {
  try {
    const { linkId } = await context.params;
    const id = Number(linkId);
    if (!Number.isInteger(id) || id <= 0) {
      return Response.json({ error: "Enlace inválido." }, { status: 400 });
    }

    const found = await db
      .select({
        link: downloadLinks,
        post: {
          id: posts.id,
          title: posts.title,
          slug: posts.slug,
          status: posts.status,
        },
      })
      .from(downloadLinks)
      .innerJoin(posts, eq(downloadLinks.postId, posts.id))
      .where(and(eq(downloadLinks.id, id), eq(downloadLinks.isActive, true)))
      .limit(1);

    if (found.length === 0 || found[0].post.status !== "published") {
      return Response.json(
        { error: "Enlace de descarga no disponible." },
        { status: 404 }
      );
    }

    const { link, post } = found[0];
    if (!isSafeUrl(link.url)) {
      return Response.json(
        { error: "La URL configurada para este enlace no es válida." },
        { status: 400 }
      );
    }

    const user = await getCurrentUser();

    // Visitor link: freely accessible to everyone
    if (link.tier === "visitor") {
      await Promise.all([
        db
          .update(downloadLinks)
          .set({ clicksCount: sql`${downloadLinks.clicksCount} + 1` })
          .where(eq(downloadLinks.id, link.id)),
        db
          .update(posts)
          .set({ downloadsCount: sql`${posts.downloadsCount} + 1` })
          .where(eq(posts.id, post.id)),
      ]);

      if (user) {
        await db.insert(downloadLogs).values({
          userId: user.id,
          postId: post.id,
          linkId: link.id,
          postTitle: post.title,
          postSlug: post.slug,
          hostName: link.hostName,
          tier: "visitor",
          creditSpent: 0,
        });
      }

      return Response.json({
        url: link.url,
        hostName: link.hostName,
        tier: "visitor",
        creditSpent: 0,
      });
    }

    // Premium / VIP / Donor direct link
    if (!user) {
      return Response.json(
        {
          error:
            "Inicia sesión o crea una cuenta de Donador / VIP para acceder a los enlaces directos sin publicidad.",
          code: "AUTH_REQUIRED",
        },
        { status: 401 }
      );
    }

    // Active VIP or Admin: unlimited downloads
    if (user.isVipActive) {
      await Promise.all([
        db
          .update(downloadLinks)
          .set({ clicksCount: sql`${downloadLinks.clicksCount} + 1` })
          .where(eq(downloadLinks.id, link.id)),
        db
          .update(posts)
          .set({ downloadsCount: sql`${posts.downloadsCount} + 1` })
          .where(eq(posts.id, post.id)),
        db.insert(downloadLogs).values({
          userId: user.id,
          postId: post.id,
          linkId: link.id,
          postTitle: post.title,
          postSlug: post.slug,
          hostName: link.hostName,
          tier: "premium",
          creditSpent: 0,
        }),
      ]);

      return Response.json({
        url: link.url,
        hostName: link.hostName,
        tier: "premium",
        unlimited: true,
        creditSpent: 0,
        creditsRemaining: user.downloadCredits,
        message: "Enlace directo desbloqueado con tu acceso VIP ilimitado.",
      });
    }

    // Donor credit check: 1 credit per unique game/post unlocked (re-downloading mirrors of same game is free)
    const txResult = await db.transaction(async (tx) => {
      // Serialize unlocks for one account, including two concurrent mirror clicks.
      await tx.select({ id: users.id }).from(users).where(eq(users.id, user.id)).for("update");
      const priorUnlock = await tx
        .select({ id: downloadLogs.id })
        .from(downloadLogs)
        .where(
          and(
            eq(downloadLogs.userId, user.id),
            eq(downloadLogs.postId, post.id),
            eq(downloadLogs.tier, "premium"),
            gt(downloadLogs.creditSpent, 0)
          )
        )
        .limit(1);

      if (priorUnlock.length > 0) {
        const [freshUser] = await tx
          .select({ downloadCredits: users.downloadCredits })
          .from(users)
          .where(eq(users.id, user.id))
          .limit(1);

        await tx.insert(downloadLogs).values({
          userId: user.id,
          postId: post.id,
          linkId: link.id,
          postTitle: post.title,
          postSlug: post.slug,
          hostName: link.hostName,
          tier: "premium",
          creditSpent: 0,
        });

        await tx
          .update(downloadLinks)
          .set({ clicksCount: sql`${downloadLinks.clicksCount} + 1` })
          .where(eq(downloadLinks.id, link.id));

        return {
          ok: true as const,
          creditSpent: 0,
          alreadyUnlocked: true,
          creditsRemaining: freshUser?.downloadCredits ?? 0,
        };
      }

      // Atomic credit deduction
      const updated = await tx
        .update(users)
        .set({
          downloadCredits: sql`${users.downloadCredits} - 1`,
          updatedAt: new Date(),
        })
        .where(and(eq(users.id, user.id), gte(users.downloadCredits, 1)))
        .returning({ downloadCredits: users.downloadCredits });

      if (updated.length === 0) {
        return { ok: false as const };
      }

      await tx.insert(downloadLogs).values({
        userId: user.id,
        postId: post.id,
        linkId: link.id,
        postTitle: post.title,
        postSlug: post.slug,
        hostName: link.hostName,
        tier: "premium",
        creditSpent: 1,
      });

      await tx
        .update(downloadLinks)
        .set({ clicksCount: sql`${downloadLinks.clicksCount} + 1` })
        .where(eq(downloadLinks.id, link.id));

      await tx
        .update(posts)
        .set({ downloadsCount: sql`${posts.downloadsCount} + 1` })
        .where(eq(posts.id, post.id));

      return {
        ok: true as const,
        creditSpent: 1,
        alreadyUnlocked: false,
        creditsRemaining: updated[0].downloadCredits,
      };
    });

    if (!txResult.ok) {
      return Response.json(
        {
          error:
            "No tienes créditos de descarga directa disponibles. Dona desde $1 USD para obtener 10 descargas directas o suscríbete a un plan VIP ilimitado.",
          code: "NO_CREDITS",
        },
        { status: 403 }
      );
    }

    return Response.json({
      url: link.url,
      hostName: link.hostName,
      tier: "premium",
      unlimited: false,
      creditSpent: txResult.creditSpent,
      alreadyUnlocked: txResult.alreadyUnlocked,
      creditsRemaining: txResult.creditsRemaining,
      message: txResult.alreadyUnlocked
        ? "Ya habías desbloqueado esta publicación. No se descontó ningún crédito."
        : `Enlace directo desbloqueado (-1 crédito). Te quedan ${txResult.creditsRemaining} descargas directas.`,
    });
  } catch (err) {
    console.error("Error procesando descarga:", err);
    return Response.json(
      { error: "Error al procesar el enlace de descarga." },
      { status: 500 }
    );
  }
}
