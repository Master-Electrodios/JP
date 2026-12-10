import Link from "next/link";
import {
  ArrowRight,
  Crown,
  Flame,
  ListChecks,
  Search,
  ShoppingBag,
  Sparkles,
  Wrench,
  Zap,
} from "lucide-react";
import { getSiteSettings } from "@/lib/settings";
import { getCurrentUser } from "@/lib/auth";
import { getPublicPosts, getSectionCounts } from "@/lib/queries";
import { PostCard } from "@/components/PostCard";
import { HomeCatalog } from "@/components/HomeCatalog";

export const dynamic = "force-dynamic";
export const metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  const [settings, user] = await Promise.all([
    getSiteSettings(),
    getCurrentUser(),
  ]);

  if (settings.maintenanceMode && user?.role !== "admin") {
    return (
      <div className="max-w-xl mx-auto px-4 py-28 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center bg-amber-500/15 border border-amber-500/30 text-amber-400">
          <Wrench className="w-8 h-8" />
        </div>
        <h1 className="font-display font-bold text-3xl text-white">
          {settings.siteName} — En Mantenimiento
        </h1>
        <p className="text-[var(--jp-muted)] leading-relaxed">
          {settings.maintenanceMessage}
        </p>
      </div>
    );
  }

  const [featuredPosts, latestPosts, counts] = await Promise.all([
    getPublicPosts({ featuredOnly: true, limit: 4 }),
    getPublicPosts({ limit: Math.max(settings.postsPerPage, 12) }),
    getSectionCounts(),
  ]);

  return (
    <div className="space-y-14 pb-8">
      {/* Hero Spotlight */}
      {settings.showHero ? (
        <section className="relative overflow-hidden border-b border-[var(--jp-border)]">
          <div className="absolute inset-0">
            <img
              src={settings.heroImageUrl || "/images/hero-vault.jpg"}
              alt={settings.siteName}
              className="w-full h-full object-cover object-center"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(90deg, rgba(10,11,14,0.94) 0%, rgba(10,11,14,0.82) 55%, rgba(10,11,14,0.52) 100%), linear-gradient(180deg, rgba(10,11,14,0.25) 0%, var(--jp-bg) 100%)",
              }}
            />
          </div>

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20 lg:py-24">
            <div className="max-w-2xl space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-sm border border-white/15 text-xs font-semibold text-amber-300">
                <Zap className="w-3.5 h-3.5" />
                <span>{settings.heroBadge}</span>
              </div>

              <h1 className="font-display font-extrabold text-4xl sm:text-5xl lg:text-6xl tracking-tight text-white leading-[1.05]">
                {settings.heroTitle || settings.siteName}
              </h1>

              <p className="font-display text-lg sm:text-xl font-semibold text-[var(--jp-primary-hover)]">
                &ldquo;{settings.slogan}&rdquo;
              </p>

              <p className="text-sm sm:text-base text-gray-300 leading-relaxed max-w-xl">
                {settings.heroSubtitle}
              </p>

              {/* Inline Search Form */}
              <form
                action="/buscar"
                method="GET"
                className="flex items-center gap-2 max-w-xl pt-1"
              >
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[var(--jp-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    name="q"
                    placeholder="Buscar juego, programa, categoría o descripción..."
                    className="jp-input w-full pl-10 pr-4 py-3 text-sm bg-black/75 backdrop-blur-md"
                  />
                </div>
                <button
                  type="submit"
                  className="jp-btn-primary px-5 py-3 rounded-[0.625rem] text-sm font-bold whitespace-nowrap cursor-pointer shadow-lg"
                >
                  Buscar
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href="#catalogo"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white text-gray-950 font-bold text-sm hover:bg-gray-200 transition-colors"
                >
                  <span>{settings.heroPrimaryCta}</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <Link
                  href="/vip"
                  className="jp-btn-vip inline-flex items-center gap-2 px-5 py-2.5 rounded-lg font-bold text-sm"
                >
                  <Crown className="w-4 h-4" />
                  <span>{settings.heroSecondaryCta}</span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-14">
        {/* Featured Spotlight */}
        {featuredPosts.length > 0 ? (
          <section className="space-y-5">
            <div className="flex items-end justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-400 mb-1">
                  <Flame className="w-3.5 h-3.5" />
                  <span>Recomendados</span>
                </div>
                <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
                  {settings.featuredSectionTitle}
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {featuredPosts.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>
          </section>
        ) : null}

        {/* Full Interactive Catalog */}
        <HomeCatalog
          initialPosts={latestPosts}
          sectionTitle={settings.latestSectionTitle}
          counts={counts}
        />

        {/* Quick Feature Pillars */}
        {settings.showQuickFeatures ? (
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Link
              href="/vip"
              className="jp-card jp-card-hover p-5 space-y-2 border-amber-500/30"
            >
              <div className="w-10 h-10 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
                <Crown className="w-5 h-5" />
              </div>
              <h3 className="font-display font-bold text-white text-base">
                Donadores y VIP
              </h3>
              <p className="text-xs text-[var(--jp-muted)] leading-relaxed">
                Cada $1 USD equivale a {settings.creditsPerDollar} descargas directas (Mediafire, Pixeldrain, Gofile, Google Drive). VIP ilimitado.
              </p>
            </Link>

            <Link href="/trucos" className="jp-card jp-card-hover p-5 space-y-2">
              <div className="w-10 h-10 rounded-lg bg-red-500/15 border border-red-500/30 flex items-center justify-center text-[var(--jp-primary)]">
                <Sparkles className="w-5 h-5" />
              </div>
              <h3 className="font-display font-bold text-white text-base">
                Trucos de Juegos
              </h3>
              <p className="text-xs text-[var(--jp-muted)] leading-relaxed">
                Agrupados por juego. Haz clic en cualquier código para copiarlo al instante o descarga la lista completa de varios juegos.
              </p>
            </Link>

            <Link
              href="/lista-de-juegos"
              className="jp-card jp-card-hover p-5 space-y-2"
            >
              <div className="w-10 h-10 rounded-lg bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400">
                <ListChecks className="w-5 h-5" />
              </div>
              <h3 className="font-display font-bold text-white text-base">
                Lista por Subir
              </h3>
              <p className="text-xs text-[var(--jp-muted)] leading-relaxed">
                Revisa los próximos juegos y programas organizados por plataforma y vota para darles prioridad de subida.
              </p>
            </Link>

            <Link href="/tienda" className="jp-card jp-card-hover p-5 space-y-2">
              <div className="w-10 h-10 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <h3 className="font-display font-bold text-white text-base">
                Tienda Virtual
              </h3>
              <p className="text-xs text-[var(--jp-muted)] leading-relaxed">
                Paquetes exclusivos de archivos digitales, recursos 3D, utilidades y contenido de pago con acceso inmediato.
              </p>
            </Link>
          </section>
        ) : null}
      </div>
    </div>
  );
}
