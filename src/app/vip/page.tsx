import { Crown } from "lucide-react";
import { getSiteSettings } from "@/lib/settings";
import { getCurrentUser } from "@/lib/auth";
import { VipClient } from "@/components/VipClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Donación y Suscripción VIP",
  description:
    "Dona desde $1 USD para obtener 10 descargas directas o suscríbete a VIP Mensual, Anual o De por Vida con enlaces ilimitados.",
};

export default async function VipPage() {
  const [settings, user] = await Promise.all([
    getSiteSettings(),
    getCurrentUser(),
  ]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-2 border-b border-[var(--jp-border)] pb-6">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-400">
          <Crown className="w-4 h-4" />
          <span>Acceso Directo sin Limitaciones</span>
        </div>
        <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-white">
          Donación y Suscripción VIP
        </h1>
        <p className="text-sm text-[var(--jp-muted)] max-w-2xl">
          Apoya a {settings.siteName} para mantener los enlaces activos y desbloquea descargas directas en Mediafire, Pixeldrain, Gofile, MegaUP, Google Drive, Rapidgator y Blomp.
        </p>
      </div>

      <VipClient settings={settings} initialUser={user} />
    </div>
  );
}
