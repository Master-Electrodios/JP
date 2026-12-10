import { z } from "zod";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { storeItems, storeOrders, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { isSafeUrl, slugify } from "@/lib/utils";

export const dynamic = "force-dynamic";

const itemSchema = z.object({
  id: z.coerce.number().int().positive().optional(),
  title: z.string().trim().min(2).max(200),
  category: z.string().trim().min(1).max(100),
  coverUrl: z
    .string()
    .trim()
    .refine((u) => isSafeUrl(u), "URL de portada inválida"),
  version: z.string().trim().max(80).optional().default("1.0"),
  fileSize: z.string().trim().max(60).optional().default("N/A"),
  description: z.string().trim().min(4).max(4000),
  features: z.array(z.string().trim()).optional().default([]),
  priceUsd: z.coerce.number().min(0.5).max(5000),
  downloadUrl: z
    .string()
    .trim()
    .refine((u) => isSafeUrl(u), "URL de descarga inválida"),
  isActive: z.boolean().optional().default(true),
});

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const [items, orders] = await Promise.all([
    db.select().from(storeItems).orderBy(desc(storeItems.createdAt)),
    db
      .select({
        order: storeOrders,
        username: users.username,
        email: users.email,
      })
      .from(storeOrders)
      .innerJoin(users, eq(storeOrders.userId, users.id))
      .orderBy(desc(storeOrders.createdAt))
      .limit(50),
  ]);

  return Response.json({
    items,
    orders: orders.map(({ order, username, email }) => ({
      ...order,
      username,
      email,
      createdAt: order.createdAt.toISOString(),
    })),
  });
}

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = await request.json();
  const parsed = itemSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || "Datos inválidos" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const baseSlug = slugify(d.title) || `producto-${Date.now()}`;
  const conflict = await db
    .select({ id: storeItems.id })
    .from(storeItems)
    .where(eq(storeItems.slug, baseSlug))
    .limit(1);

  const [created] = await db
    .insert(storeItems)
    .values({
      slug: conflict.length > 0 ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug,
      title: d.title,
      category: d.category,
      coverUrl: d.coverUrl,
      version: d.version,
      fileSize: d.fileSize,
      description: d.description,
      features: d.features.filter(Boolean),
      priceCents: Math.round(d.priceUsd * 100),
      downloadUrl: d.downloadUrl,
      isActive: d.isActive,
    })
    .returning();

  return Response.json({ ok: true, item: created }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = await request.json();
  const parsed = itemSchema.safeParse(body);
  if (!parsed.success || !parsed.data.id) {
    return Response.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const d = parsed.data;
  const [updated] = await db
    .update(storeItems)
    .set({
      title: d.title,
      category: d.category,
      coverUrl: d.coverUrl,
      version: d.version,
      fileSize: d.fileSize,
      description: d.description,
      features: d.features.filter(Boolean),
      priceCents: Math.round(d.priceUsd * 100),
      downloadUrl: d.downloadUrl,
      isActive: d.isActive,
    })
    .where(eq(storeItems.id, d.id!))
    .returning();

  return Response.json({ ok: true, item: updated });
}

export async function DELETE(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return Response.json({ error: "ID inválido" }, { status: 400 });
  }
  await db.delete(storeItems).where(eq(storeItems.id, id));
  return Response.json({ ok: true });
}
