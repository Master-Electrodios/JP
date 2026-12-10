import { z } from "zod";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { contactMessages } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  id: z.coerce.number().int().positive(),
  status: z.enum(["unread", "read", "replied"]).optional(),
  adminNote: z.string().trim().max(1000).optional(),
});

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const rows = await db
    .select()
    .from(contactMessages)
    .orderBy(desc(contactMessages.createdAt));

  return Response.json({
    messages: rows.map((m) => ({
      ...m,
      createdAt: m.createdAt.toISOString(),
    })),
  });
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = await request.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const { id, status, adminNote } = parsed.data;
  const [updated] = await db
    .update(contactMessages)
    .set({
      ...(status ? { status } : {}),
      ...(adminNote !== undefined ? { adminNote } : {}),
    })
    .where(eq(contactMessages.id, id))
    .returning();

  return Response.json({ ok: true, message: updated });
}

export async function DELETE(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return Response.json({ error: "ID inválido" }, { status: 400 });
  }

  await db.delete(contactMessages).where(eq(contactMessages.id, id));
  return Response.json({ ok: true });
}
