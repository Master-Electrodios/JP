"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AppWindow,
  Crown,
  Disc,
  Globe,
  ListChecks,
  Menu,
  Monitor,
  Search,
  ShoppingBag,
  Smartphone,
  Sparkles,
  TabletSmartphone,
  Terminal,
  User,
  X,
} from "lucide-react";
import type { SiteSettingsData } from "@/lib/constants";
import type { SafeUser } from "@/lib/auth";

interface SearchResult {
  id: number;
  slug: string;
  title: string;
  platform: string;
  coverUrl: string;
  primaryCategory: string;
  version: string;
  fileSize: string;
}

export function Navbar({
  settings,
  user,
}: {
  settings: SiteSettingsData;
  user: SafeUser | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const isAdminRoute = pathname.startsWith("/panel-secreto");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [searchOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        const res = await fetch(
          `/api/posts?q=${encodeURIComponent(trimmed)}&limit=8`,
          { signal: controller.signal }
        );
        if (res.ok) {
          const data = await res.json();
          setResults(data.posts ?? []);
        }
      } catch {
        // ignore abort
      } finally {
        setLoading(false);
      }
    }, 180);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, searchOpen]);

  if (isAdminRoute) {
    return null;
  }

  const vis = settings.navVisibility;
  const labels = settings.navLabels;

  const categoryItems = [
    {
      key: "juegos-windows",
      href: "/seccion/juegos-windows",
      label: labels["juegos-windows"] || "Juegos Windows",
      visible: vis["juegos-windows"],
      icon: Monitor,
    },
    {
      key: "juegos-android",
      href: "/seccion/juegos-android",
      label: labels["juegos-android"] || "Juegos Android",
      visible: vis["juegos-android"],
      icon: Smartphone,
    },
    {
      key: "navegador",
      href: "/seccion/navegador",
      label: labels["navegador"] || "Navegador",
      visible: vis["navegador"],
      icon: Globe,
    },
    {
      key: "programas-windows",
      href: "/seccion/programas-windows",
      label: labels["programas-windows"] || "Programas Windows",
      visible: vis["programas-windows"],
      icon: AppWindow,
    },
    {
      key: "programas-linux",
      href: "/seccion/programas-linux",
      label: labels["programas-linux"] || "Programas Linux",
      visible: vis["programas-linux"],
      icon: Terminal,
    },
    {
      key: "aplicaciones-android",
      href: "/seccion/aplicaciones-android",
      label: labels["aplicaciones-android"] || "Apps Android",
      visible: vis["aplicaciones-android"],
      icon: TabletSmartphone,
    },
    {
      key: "sistemas-operativos",
      href: "/seccion/sistemas-operativos",
      label: labels["sistemas-operativos"] || "Sistemas Operativos",
      visible: vis["sistemas-operativos"],
      icon: Disc,
    },
    {
      key: "trucos",
      href: "/trucos",
      label: labels["trucos"] || "Trucos de Juegos",
      visible: vis["trucos"],
      icon: Sparkles,
    },
  ].filter((i) => i.visible);

  const topLinks = [
    { href: "/", label: "Inicio", visible: true },
    {
      href: "/lista-de-juegos",
      label: labels["lista"] || "Lista de Juegos",
      visible: vis.lista,
      icon: ListChecks,
    },
    {
      href: "/tienda",
      label: labels["tienda"] || "Tienda",
      visible: vis.tienda,
      icon: ShoppingBag,
    },
    {
      href: "/enlaces",
      label: labels["enlaces"] || "Enlaces",
      visible: vis.enlaces,
    },
    {
      href: "/contacto",
      label: labels["contacto"] || "Contacto",
      visible: vis.contacto,
    },
  ].filter((i) => i.visible);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    setSearchOpen(false);
    router.push(trimmed ? `/buscar?q=${encodeURIComponent(trimmed)}` : "/buscar");
  };

  return (
    <>
      {settings.showAnnouncement && settings.announcementText ? (
        <div
          className="border-b text-center text-xs sm:text-[13px] py-2 px-4"
          style={{
            background:
              "linear-gradient(90deg, rgba(230,57,70,0.16), rgba(245,158,11,0.14), rgba(230,57,70,0.16))",
            borderColor: "var(--jp-border)",
          }}
        >
          <Link
            href={settings.announcementLink || "/vip"}
            className="inline-flex items-center gap-2 font-medium text-amber-200 hover:text-white transition-colors"
          >
            <Crown className="w-3.5 h-3.5 text-[var(--jp-vip)] shrink-0" />
            <span>{settings.announcementText}</span>
          </Link>
        </div>
      ) : null}

      <header
        className="sticky top-0 z-40 backdrop-blur-xl border-b"
        style={{
          backgroundColor: "color-mix(in srgb, var(--jp-bg) 88%, transparent)",
          borderColor: "var(--jp-border)",
        }}
      >
        {/* Top bar */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3 shrink-0 group">
            {settings.logoUrl ? (
              <img
                src={settings.logoUrl}
                alt={settings.siteName}
                className="w-9 h-9 rounded-lg object-cover border border-[var(--jp-border)]"
              />
            ) : (
              <div
                className="w-9 h-9 rounded-lg flex items-center justify-center shadow-lg"
                style={{
                  background:
                    "linear-gradient(135deg, var(--jp-primary), #991b1b)",
                }}
              >
                {/* Bespoke pirate-controller crest SVG */}
                <svg
                  viewBox="0 0 28 28"
                  className="w-5 h-5 text-white"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M6 11.5C6 7.4 9.6 4.5 14 4.5C18.4 4.5 22 7.4 22 11.5C22 14.3 20.4 16.5 18.2 17.5V20.5H15.8V18.8H12.2V20.5H9.8V17.5C7.6 16.5 6 14.3 6 11.5Z"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  <circle cx="11" cy="12" r="1.6" fill="currentColor" />
                  <path
                    d="M15.4 12L18.2 12"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M5 23.5L23 23.5"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    opacity="0.6"
                  />
                </svg>
              </div>
            )}
            <div className="leading-tight">
              <span className="font-display font-bold text-lg tracking-tight text-white group-hover:text-[var(--jp-primary-hover)] transition-colors block">
                {settings.siteName}
              </span>
              <span className="hidden xl:block text-[10.5px] text-[var(--jp-muted)] max-w-[260px] truncate">
                {settings.slogan}
              </span>
            </div>
          </Link>

          {/* Primary desktop navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {topLinks.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                    active
                      ? "bg-white/10 text-white"
                      : "text-[var(--jp-muted)] hover:text-white hover:bg-white/5"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Actions: Search Lupa + VIP + Account */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Buscar publicaciones"
              title="Buscar (Ctrl+K)"
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[var(--jp-border)] bg-[var(--jp-surface)] hover:bg-[var(--jp-surface-hover)] text-sm text-[var(--jp-muted)] hover:text-white transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4 text-[var(--jp-primary)]" />
              <span className="hidden sm:inline">Buscar</span>
            </button>

            {vis.vip ? (
              <Link
                href="/vip"
                className="jp-btn-vip inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-bold whitespace-nowrap shadow-md"
              >
                <Crown className="w-4 h-4" />
                <span>{labels["vip"] || "VIP / Donar"}</span>
              </Link>
            ) : null}

            <Link
              href="/cuenta"
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[var(--jp-border)] bg-[var(--jp-surface)] hover:bg-[var(--jp-surface-hover)] text-sm font-medium text-white transition-colors whitespace-nowrap"
            >
              <User className="w-4 h-4 text-[var(--jp-muted)]" />
              {user ? (
                <span className="flex items-center gap-1.5">
                  <span className="max-w-[90px] truncate">{user.username}</span>
                  {user.isVipActive ? (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      VIP
                    </span>
                  ) : user.downloadCredits > 0 ? (
                    <span className="text-[10px] font-mono-code font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      {user.downloadCredits}
                    </span>
                  ) : null}
                </span>
              ) : (
                <span className="hidden sm:inline">Mi Cuenta</span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Abrir menú"
              className="lg:hidden p-2 rounded-lg border border-[var(--jp-border)] bg-[var(--jp-surface)] text-white"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Slim 8-Section Category Strip */}
        <div
          className="border-t"
          style={{
            borderColor: "var(--jp-border)",
            backgroundColor: "color-mix(in srgb, var(--jp-surface) 75%, transparent)",
          }}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 overflow-x-auto no-scrollbar">
            <div className="flex items-center gap-1 py-1.5 min-w-max">
              {categoryItems.map((cat) => {
                const Icon = cat.icon;
                const active = pathname === cat.href;
                return (
                  <Link
                    key={cat.key}
                    href={cat.href}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                      active
                        ? "bg-[var(--jp-primary)] text-white"
                        : "text-[var(--jp-muted)] hover:text-white hover:bg-white/5"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{cat.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileOpen ? (
          <div
            className="lg:hidden border-t px-4 py-4 space-y-2"
            style={{
              backgroundColor: "var(--jp-surface)",
              borderColor: "var(--jp-border)",
            }}
          >
            <p className="text-xs italic text-[var(--jp-muted)] pb-2 border-b border-[var(--jp-border)]">
              &ldquo;{settings.slogan}&rdquo;
            </p>
            <div className="grid grid-cols-2 gap-2">
              {topLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-sm font-medium text-white"
                >
                  {item.label}
                </Link>
              ))}
              <Link
                href="/sobre-nosotros"
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-sm font-medium text-white"
              >
                Sobre Nosotros
              </Link>
              <Link
                href="/privacidad"
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-sm font-medium text-white"
              >
                Privacidad
              </Link>
            </div>
          </div>
        ) : null}
      </header>

      {/* Search Modal (Lupa) */}
      {searchOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-2xl jp-card shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--jp-border)]"
            >
              <Search className="w-5 h-5 text-[var(--jp-primary)] shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar por nombre, categoría o palabra en la descripción..."
                className="flex-1 bg-transparent text-white placeholder-[var(--jp-muted)] text-sm sm:text-base focus:outline-none"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="text-xs text-[var(--jp-muted)] hover:text-white px-2 py-1"
                >
                  Limpiar
                </button>
              ) : null}
              <button
                type="submit"
                className="jp-btn-primary px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
              >
                Buscar
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Cerrar búsqueda"
                className="p-1 text-[var(--jp-muted)] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </form>

            <div className="max-h-96 overflow-y-auto p-3">
              {!query.trim() ? (
                <div className="py-6 px-3 text-center space-y-3">
                  <p className="text-sm text-[var(--jp-muted)]">
                    Escribe un título, categoría (ej. <span className="text-white">Terror</span>,{" "}
                    <span className="text-white">Simulación</span>,{" "}
                    <span className="text-white">3D</span>) o cualquier palabra clave.
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {["SIMULACIÓN", "Terror", "Android", "Linux", "Blender", "Navegador"].map(
                      (tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => setQuery(tag)}
                          className="px-3 py-1 rounded-full text-xs border border-[var(--jp-border)] bg-white/5 hover:border-[var(--jp-primary)] text-gray-200 cursor-pointer"
                        >
                          {tag}
                        </button>
                      )
                    )}
                  </div>
                </div>
              ) : loading ? (
                <div className="py-10 text-center text-sm text-[var(--jp-muted)]">
                  Buscando en el catálogo...
                </div>
              ) : results.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <p className="text-sm text-white font-medium">
                    No se encontraron publicaciones para &ldquo;{query}&rdquo;.
                  </p>
                  <p className="text-xs text-[var(--jp-muted)]">
                    Puedes consultar la{" "}
                    <Link
                      href="/lista-de-juegos"
                      onClick={() => setSearchOpen(false)}
                      className="text-[var(--jp-primary)] underline"
                    >
                      Lista por Subir
                    </Link>{" "}
                    o pedirlo en{" "}
                    <Link
                      href="/contacto"
                      onClick={() => setSearchOpen(false)}
                      className="text-[var(--jp-primary)] underline"
                    >
                      Contacto
                    </Link>
                    .
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {results.map((item) => (
                    <Link
                      key={item.id}
                      href={`/publicacion/${item.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 transition-colors"
                    >
                      <img
                        src={item.coverUrl}
                        alt={item.title}
                        className="w-14 h-10 rounded object-cover shrink-0 border border-[var(--jp-border)]"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-white truncate">
                          {item.title}
                        </p>
                        <p className="text-xs text-[var(--jp-muted)] truncate">
                          <span className="text-[var(--jp-primary)] font-semibold">
                            {item.primaryCategory}
                          </span>{" "}
                          · {item.platform} · {item.version}
                        </p>
                      </div>
                      <span className="text-xs font-mono-code text-[var(--jp-muted)] shrink-0">
                        {item.fileSize}
                      </span>
                    </Link>
                  ))}
                  <div className="pt-2 border-t border-[var(--jp-border)] text-center">
                    <button
                      type="button"
                      onClick={handleSearchSubmit}
                      className="text-xs font-medium text-[var(--jp-primary)] hover:underline cursor-pointer"
                    >
                      Ver todos los resultados para &ldquo;{query}&rdquo; →
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
