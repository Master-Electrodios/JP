import { and, eq } from "drizzle-orm";
import { ShoppingBag } from "lucide-react";
import { db } from "@/db";
import { storeOrders } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getPublicStoreItems } from "@/lib/queries";
import { getSiteSettings } from "@/lib/settings";
import { StoreClient } from "@/components/StoreClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Tienda Virtual",
  description:
    "Archivos digitales exclusivos, paquetes de recursos 3D, utilidades y contenido de pago con descarga tras verificar el pago.",
};

export default async function StorePage() {
  const [items, user, settings] = await Promise.all([
    getPublicStoreItems(),
    getCurrentUser(),
    getSiteSettings(),
  ]);

  let ownedIds: number[] = [];
  if (user) {
    const orders = await db
      .select({ itemId: storeOrders.itemId })
      .from(storeOrders)
      .where(and(eq(storeOrders.userId, user.id), eq(storeOrders.status, "paid")));
    ownedIds = Array.from(new Set(orders.map((o) => o.itemId)));
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-2 border-b border-[var(--jp-border)] pb-6">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-400">
          <ShoppingBag className="w-4 h-4" />
          <span>Archivos Digitales Exclusivos</span>
        </div>
        <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-white">
          Tienda Virtual
        </h1>
        <p className="text-sm text-[var(--jp-muted)] max-w-2xl">
          Adquiere paquetes de archivos de pago con entrega digital tras la confirmación del pago. Tus compras quedan guardadas para siempre en el historial de tu cuenta.
        </p>
      </div>

      <StoreClient
        items={items}
        initialOwnedIds={ownedIds}
        isAuthenticated={Boolean(user)}
        currencySymbol={settings.currencySymbol}
      />
    </div>
  );
}
