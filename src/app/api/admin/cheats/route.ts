import { z } from "zod";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { cheats } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { parseCheatsSpreadsheet } from "@/lib/utils";

export const dynamic = "force-dynamic";

const singleCheatSchema = z.object({
  gameName: z.string().trim().min(1).max(200),
  code: z.string().trim().min(1).max(200),
  purpose: z.string().trim().min(1).max(255),
  description: z.string().trim().max(2000).optional().default(""),
});

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const rows = await db
    .select()
    .from(cheats)
    .orderBy(asc(cheats.gameName), asc(cheats.id));

  return Response.json({ cheats: rows });
}

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();

    // Bulk import from Excel paste
    if (typeof body.raw === "string") {
      const parsedRows = parseCheatsSpreadsheet(body.raw);
      if (parsedRows.length === 0) {
        return Response.json(
          {
            error:
              "No se detectaron filas válidas. Pega columnas: Nombre del juego | Código de truco | Para qué sirve | Descripción.",
          },
          { status: 400 }
        );
      }

      const inserted = await db.insert(cheats).values(parsedRows).returning();
      return Response.json(
        { ok: true, count: inserted.length, cheats: inserted },
        { status: 201 }
      );
    }

    // Single row
    const parsed = singleCheatSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const [created] = await db.insert(cheats).values(parsed.data).returning();
    return Response.json({ ok: true, count: 1, cheat: created }, { status: 201 });
  } catch (err) {
    console.error("Error guardando trucos:", err);
    return Response.json(
      { error: "No se pudieron guardar los trucos." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const idParam = searchParams.get("id");
  const gameName = searchParams.get("gameName");

  if (idParam) {
    const id = Number(idParam);
    if (!Number.isInteger(id) || id <= 0) {
      return Response.json({ error: "ID inválido" }, { status: 400 });
    }
    await db.delete(cheats).where(eq(cheats.id, id));
    return Response.json({ ok: true });
  }

  if (gameName) {
    await db.delete(cheats).where(eq(cheats.gameName, gameName));
    return Response.json({ ok: true });
  }

  return Response.json({ error: "Especifica id o gameName" }, { status: 400 });
}
