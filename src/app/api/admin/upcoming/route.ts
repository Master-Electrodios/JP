import { z } from "zod";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { upcomingItems } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { inferUpcomingGroup, parseUpcomingSpreadsheet } from "@/lib/utils";

export const dynamic = "force-dynamic";

const singleSchema = z.object({
  groupName: z.string().trim().max(160).optional(),
  fileName: z.string().trim().min(1).max(220),
  platform: z.string().trim().min(1).max(120),
  description: z.string().trim().max(2000).optional().default(""),
  status: z.enum(["pending", "in_progress", "uploaded"]).optional().default("pending"),
});

const patchSchema = z.object({
  id: z.coerce.number().int().positive(),
  status: z.enum(["pending", "in_progress", "uploaded"]).optional(),
  groupName: z.string().trim().min(1).max(160).optional(),
  fileName: z.string().trim().min(1).max(220).optional(),
  platform: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(2000).optional(),
});

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const rows = await db
    .select()
    .from(upcomingItems)
    .orderBy(asc(upcomingItems.groupName), asc(upcomingItems.fileName));

  return Response.json({ items: rows });
}

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();

    if (typeof body.raw === "string") {
      const defaultGroup =
        typeof body.defaultGroup === "string" ? body.defaultGroup : undefined;
      const parsedRows = parseUpcomingSpreadsheet(body.raw, defaultGroup);
      if (parsedRows.length === 0) {
        return Response.json(
          {
            error:
              "No se detectaron filas válidas. Pega columnas: Nombre del Archivo | Plataforma | Descripción (o 4 columnas: Grupo | Nombre | Plataforma | Descripción).",
          },
          { status: 400 }
        );
      }

      const inserted = await db
        .insert(upcomingItems)
        .values(parsedRows.map((r) => ({ ...r, status: "pending" })))
        .returning();

      return Response.json(
        { ok: true, count: inserted.length, items: inserted },
        { status: 201 }
      );
    }

    const parsed = singleSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const [created] = await db
      .insert(upcomingItems)
      .values({
        groupName: d.groupName?.trim() || inferUpcomingGroup(d.platform),
        fileName: d.fileName,
        platform: d.platform,
        description: d.description,
        status: d.status,
      })
      .returning();

    return Response.json({ ok: true, count: 1, item: created }, { status: 201 });
  } catch (err) {
    console.error("Error guardando lista:", err);
    return Response.json(
      { error: "No se pudieron guardar los elementos." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = await request.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const { id, ...fields } = parsed.data;
  const [updated] = await db
    .update(upcomingItems)
    .set(fields)
    .where(eq(upcomingItems.id, id))
    .returning();

  if (!updated) {
    return Response.json({ error: "Elemento no encontrado" }, { status: 404 });
  }
  return Response.json({ ok: true, item: updated });
}

export async function DELETE(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  const groupName = searchParams.get("groupName");

  if (Number.isInteger(id) && id > 0) {
    await db.delete(upcomingItems).where(eq(upcomingItems.id, id));
    return Response.json({ ok: true });
  }
  if (groupName) {
    await db.delete(upcomingItems).where(eq(upcomingItems.groupName, groupName));
    return Response.json({ ok: true });
  }
  return Response.json({ error: "Parámetro inválido" }, { status: 400 });
}
