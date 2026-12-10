import { z } from "zod";
import { db } from "@/db";
import { staticPages } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

const pageSchema = z.object({
  slug: z.enum(["sobre-nosotros", "privacidad"]),
  title: z.string().trim().min(2).max(180),
  subtitle: z.string().trim().max(255).optional().default(""),
  content: z.string().trim().min(5).max(30000),
});

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const rows = await db.select().from(staticPages);
  return Response.json({ pages: rows });
}

export async function PUT(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = await request.json();
  const parsed = pageSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || "Datos inválidos" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const [saved] = await db
    .insert(staticPages)
    .values({
      slug: d.slug,
      title: d.title,
      subtitle: d.subtitle,
      content: d.content,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: staticPages.slug,
      set: {
        title: d.title,
        subtitle: d.subtitle,
        content: d.content,
        updatedAt: new Date(),
      },
    })
    .returning();

  return Response.json({ ok: true, page: saved });
}
