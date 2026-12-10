import { z } from "zod";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { externalLinks } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { isSafeUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

const linkSchema = z.object({
  id: z.coerce.number().int().positive().optional(),
  title: z.string().trim().min(2).max(160),
  url: z
    .string()
    .trim()
    .refine((u) => isSafeUrl(u), "URL inválida (usa https://)"),
  description: z.string().trim().min(2).max(1000),
  category: z.string().trim().min(1).max(80).default("Recomendada"),
  badge: z.string().trim().max(40).optional().nullable(),
  sortOrder: z.coerce.number().int().optional().default(0),
  isActive: z.boolean().optional().default(true),
});

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const rows = await db
    .select()
    .from(externalLinks)
    .orderBy(asc(externalLinks.sortOrder), asc(externalLinks.id));
  return Response.json({ links: rows });
}

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = await request.json();
  const parsed = linkSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || "Datos inválidos" },
      { status: 400 }
    );
  }

  const { id: _ignore, ...data } = parsed.data;
  void _ignore;
  const [created] = await db
    .insert(externalLinks)
    .values({ ...data, badge: data.badge || null })
    .returning();
  return Response.json({ ok: true, link: created }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = await request.json();
  const parsed = linkSchema.safeParse(body);
  if (!parsed.success || !parsed.data.id) {
    return Response.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const { id, ...data } = parsed.data;
  const [updated] = await db
    .update(externalLinks)
    .set({ ...data, badge: data.badge || null })
    .where(eq(externalLinks.id, id))
    .returning();
  return Response.json({ ok: true, link: updated });
}

export async function DELETE(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return Response.json({ error: "ID inválido" }, { status: 400 });
  }
  await db.delete(externalLinks).where(eq(externalLinks.id, id));
  return Response.json({ ok: true });
}
