import { randomUUID } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { storeItems, storeOrders, transactions, users } from "@/db/schema";
import { getCurrentUser, requireAdmin } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";

type Kind = "donation" | "subscription" | "store";
const payload = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("donation"), amountUsd: z.coerce.number().int().min(1).max(500) }),
  z.object({ kind: z.literal("subscription"), plan: z.enum(["monthly", "yearly", "lifetime"]) }),
  z.object({ kind: z.literal("store"), itemId: z.coerce.number().int().positive() }),
]);
const names = { monthly: "Mensual", yearly: "Anual", lifetime: "De por vida" } as const;
const failure = (error: string, status: number) => Response.json({ error }, { status });
function pending(referenceCode: string | null) {
  return Response.json({ ok: true, pending: true, referenceCode,
    message: `Solicitud ${referenceCode} pendiente. Contacta con el equipo indicando esta referencia para acordar el pago. No se ha cobrado ni activado el acceso.` }, { status: 202 });
}

export async function requestPayment(kind: Kind, req: Request) {
  const user = await getCurrentUser();
  if (!user) return failure("Inicia sesión para registrar una solicitud.", 401);
  const body: unknown = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) return failure("Solicitud inválida.", 400);
  const parsed = payload.safeParse({ ...body, kind });
  if (!parsed.success) return failure("Revisa el importe, plan o archivo solicitado.", 400);
  const d = parsed.data;
  const settings = await getSiteSettings();
  try {
    return await db.transaction(async tx => {
      const [account] = await tx.select().from(users).where(eq(users.id, user.id)).for("update");
      if (!account) return failure("Cuenta no disponible.", 401);
      let amountCents: number;
      let description: string;
      let creditsAdded = 0;
      let itemId: number | null = null;
      let plan: keyof typeof names | null = null;
      if (d.kind === "donation") {
        amountCents = d.amountUsd * 100;
        creditsAdded = d.amountUsd * settings.creditsPerDollar;
        description = `Donación de $${d.amountUsd} USD · ${creditsAdded} créditos`;
      } else if (d.kind === "subscription") {
        if (account.role === "vip" && account.vipPlan === "lifetime") return failure("Tu plan vitalicio ya está activo.", 409);
        plan = d.plan;
        amountCents = Math.round(100 * ({ monthly: settings.monthlyPriceUsd, yearly: settings.yearlyPriceUsd, lifetime: settings.lifetimePriceUsd })[plan]);
        description = `Suscripción VIP · ${names[plan]}`;
      } else {
        const [item] = await tx.select({ id: storeItems.id, title: storeItems.title, price: storeItems.priceCents }).from(storeItems).where(and(eq(storeItems.id, d.itemId), eq(storeItems.isActive, true)));
        if (!item) return failure("El archivo no está disponible.", 404);
        const [owned] = await tx.select({ id: storeOrders.id }).from(storeOrders).where(and(eq(storeOrders.userId, user.id), eq(storeOrders.itemId, item.id), eq(storeOrders.status, "paid"))).limit(1);
        if (owned) return Response.json({ ok: true, alreadyOwned: true, message: "Ya tienes este archivo en Mi Cuenta." });
        amountCents = item.price; itemId = item.id; description = `Tienda · ${item.title}`;
      }
      if (!Number.isSafeInteger(amountCents) || amountCents <= 0 || !Number.isSafeInteger(creditsAdded)) return failure("Revisa el precio con el equipo de soporte.", 409);
      const waiting = await tx.select().from(transactions).where(and(eq(transactions.userId, user.id), eq(transactions.status, "pending")));
      const same = waiting.find(r => r.kind === d.kind && r.storeItemId === itemId && r.plan === plan && r.amountCents === amountCents && r.creditsAdded === creditsAdded);
      if (same) return pending(same.referenceCode);
      if (waiting.length >= 12) return failure("Ya tienes solicitudes pendientes. Consulta Mi Cuenta antes de añadir otra.", 429);
      const referenceCode = `JP-${randomUUID()}`;
      await tx.insert(transactions).values({ userId: user.id, kind: d.kind, storeItemId: itemId, plan, amountCents, creditsAdded, description, paymentMethod: "manual", referenceCode, status: "pending" });
      return pending(referenceCode);
    });
  } catch { return failure("No se pudo registrar la solicitud. No se ha realizado ningún cargo.", 500); }
}

export async function reviewPayment(req: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;
  const checked = z.object({ id: z.number().int().positive(), decision: z.enum(["approve", "reject"]) }).safeParse(await req.json().catch(() => null));
  if (!checked.success) return failure("Revisión inválida.", 400);
  try {
    return await db.transaction(async tx => {
      const [r] = await tx.select().from(transactions).where(eq(transactions.id, checked.data.id)).for("update");
      if (!r) return failure("Solicitud no encontrada.", 404);
      if (r.paymentMethod !== "manual" || r.status !== "pending") return failure("La solicitud ya no está pendiente. No se han duplicado los beneficios.", 409);
      if (checked.data.decision === "reject") {
        await tx.update(transactions).set({ status: "rejected", reviewedBy: auth.user.id, reviewedAt: new Date() }).where(eq(transactions.id, r.id));
        return Response.json({ ok: true, message: "Solicitud rechazada. No se han concedido beneficios." });
      }
      const [account] = await tx.select().from(users).where(eq(users.id, r.userId)).for("update");
      if (!account) return failure("La cuenta ya no está disponible.", 404);
      if (r.kind === "donation") {
        await tx.update(users).set({ role: account.role === "visitor" ? "donor" : account.role, downloadCredits: sql`${users.downloadCredits} + ${r.creditsAdded}`, totalDonatedCents: sql`${users.totalDonatedCents} + ${r.amountCents}`, updatedAt: new Date() }).where(eq(users.id, account.id));
      } else if (r.kind === "subscription" && (r.plan === "monthly" || r.plan === "yearly" || r.plan === "lifetime")) {
        if (account.role === "vip" && account.vipPlan === "lifetime") return failure("Ya dispone de VIP vitalicio. Revisa el ingreso antes de rechazar esta solicitud.", 409);
        const base = Math.max(Date.now(), account.vipExpiresAt?.getTime() || 0);
        await tx.update(users).set({ role: account.role === "admin" ? "admin" : "vip", vipPlan: r.plan, vipExpiresAt: r.plan === "lifetime" ? null : new Date(base + (r.plan === "yearly" ? 365 : 30) * 86400000), totalDonatedCents: sql`${users.totalDonatedCents} + ${r.amountCents}`, updatedAt: new Date() }).where(eq(users.id, account.id));
      } else if (r.kind === "store" && r.storeItemId) {
        const [item] = await tx.select({ id: storeItems.id, title: storeItems.title }).from(storeItems).where(and(eq(storeItems.id, r.storeItemId), eq(storeItems.isActive, true))).for("update");
        if (!item) return failure("El archivo ya no está a la venta. Revisa la solicitud.", 409);
        const [owned] = await tx.select({ id: storeOrders.id }).from(storeOrders).where(and(eq(storeOrders.userId, account.id), eq(storeOrders.itemId, item.id), eq(storeOrders.status, "paid"))).limit(1);
        if (owned) return failure("Esta cuenta ya tiene el archivo. Verifica que no se trate de un ingreso duplicado.", 409);
        await tx.insert(storeOrders).values({ userId: account.id, itemId: item.id, itemTitle: item.title, amountCents: r.amountCents, paymentMethod: "manual", status: "paid" });
        await tx.update(storeItems).set({ salesCount: sql`${storeItems.salesCount} + 1` }).where(eq(storeItems.id, item.id));
      } else return failure("La solicitud ya no tiene un producto o plan válido.", 409);
      await tx.update(transactions).set({ status: "completed", reviewedBy: auth.user.id, reviewedAt: new Date() }).where(eq(transactions.id, r.id));
      return Response.json({ ok: true, message: "Ingreso confirmado y acceso acreditado." });
    });
  } catch { return failure("No se pudo completar la revisión. Actualiza la lista antes de reintentar.", 500); }
}
