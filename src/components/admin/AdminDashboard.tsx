"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Crown,
  ExternalLink,
  FileText,
  Flag,
  FolderKanban,
  Globe,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Mail,
  MessageSquare,
  Palette,
  ShoppingBag,
  Server,
  ReceiptText,
  Sparkles,
  Users,
} from "lucide-react";
import type { SafeUser } from "@/lib/auth";
import type { SiteSettingsData } from "@/lib/constants";
import { formatCents, formatDateEs } from "@/lib/utils";
import { AdminPostsTab } from "./AdminPostsTab";
import { AdminCheatsTab, AdminUpcomingTab } from "./AdminExcelTabs";
import {
  AdminMessagesTab,
  AdminReportsTab,
  AdminReviewsTab,
  AdminUsersTab,
} from "./AdminModerationTabs";
import {
  AdminExternalLinksTab,
  AdminStaticPagesTab,
  AdminStoreTab,
} from "./AdminStoreLinksPagesTabs";
import { AdminSettingsTab } from "./AdminSettingsTab";

import { AdminPaymentsTab } from "./AdminPaymentsTab";
import { AdminDeploymentTab } from "./AdminDeploymentTab";

type TabId =
  | "pagos"
  | "despliegue"
  | "resumen"
  | "publicaciones"
  | "trucos"
  | "lista"
  | "reportes"
  | "mensajes"
  | "opiniones"
  | "usuarios"
  | "tienda"
  | "enlaces"
  | "paginas"
  | "ajustes";

interface OverviewData {
  stats: {
    totalPosts: number;
    totalDownloads: number;
    totalUsers: number;
    vipUsers: number;
    donorUsers: number;
    openReports: number;
    unreadMessages: number;
    totalCheats: number;
    totalUpcoming: number;
    totalStoreItems: number;
    totalReviews: number;
  };
  recentReports: Array<{
    id: number;
    postTitle: string;
    reason: string;
    message: string;
    status: string;
    createdAt: string;
  }>;
  recentMessages: Array<{
    id: number;
    name: string;
    contact: string;
    message: string;
    status: string;
    createdAt: string;
  }>;
  recentTransactions: Array<{
    id: number;
    username: string;
    description: string;
    amountCents: number;
    createdAt: string;
  }>;
}

export function AdminDashboard({
  adminUser,
  initialSettings,
}: {
  adminUser: SafeUser;
  initialSettings: SiteSettingsData;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("resumen");
  const [settings, setSettings] = useState<SiteSettingsData>(initialSettings);
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [toast, setToast] = useState<{
    text: string;
    type: "ok" | "err";
  } | null>(null);

  const notify = useCallback((text: string, type: "ok" | "err" = "ok") => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const loadOverview = useCallback(async () => {
    const res = await fetch("/api/admin/overview");
    if (res.ok) {
      setOverview(await res.json());
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  const navItems: Array<{
    id: TabId;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }> = [
    { id: "resumen", label: "Resumen", icon: LayoutDashboard },
    { id: "publicaciones", label: "Publicaciones", icon: FolderKanban },
    { id: "trucos", label: "Trucos (Excel)", icon: Sparkles },
    { id: "lista", label: "Lista por Subir (Excel)", icon: ListChecks },
    {
      id: "reportes",
      label: "Reportes",
      icon: Flag,
      badge: overview?.stats.openReports,
    },
    {
      id: "mensajes",
      label: "Contacto / Mensajes",
      icon: Mail,
      badge: overview?.stats.unreadMessages,
    },
    { id: "opiniones", label: "Opiniones", icon: MessageSquare },
    { id: "usuarios", label: "Usuarios y VIP", icon: Users },
    { id: "pagos", label: "Verificar pagos", icon: ReceiptText },
    { id: "tienda", label: "Tienda Virtual", icon: ShoppingBag },
    { id: "enlaces", label: "Enlaces Recomendados", icon: Globe },
    { id: "paginas", label: "Sobre Nosotros / Legal", icon: FileText },
    { id: "ajustes", label: "Personalizar Todo", icon: Palette },
    { id: "despliegue", label: "Despliegue", icon: Server },
  ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#08090d] text-white">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-[var(--jp-border)] bg-[#0e1016] flex flex-col">
        <div className="p-4 border-b border-[var(--jp-border)] flex items-center justify-between">
          <div>
            <p className="font-display font-extrabold text-base text-white">
              {settings.siteName}
            </p>
            <p className="text-[11px] text-amber-400 font-semibold">
              Panel de Control Oculto
            </p>
          </div>
          <Link
            href="/"
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300"
            title="Ver sitio público"
          >
            <ExternalLink className="w-4 h-4" />
          </Link>
        </div>

        <nav className="p-2.5 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-x-visible flex-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? "bg-[var(--jp-primary)] text-white"
                    : "text-[var(--jp-muted)] hover:text-white hover:bg-white/5"
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.badge && item.badge > 0 ? (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono-code font-bold ${
                      active
                        ? "bg-black/30 text-white"
                        : "bg-red-500 text-white"
                    }`}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[var(--jp-border)] hidden lg:flex items-center justify-between text-xs">
          <div className="min-w-0">
            <p className="font-bold text-white truncate">{adminUser.username}</p>
            <p className="text-[10px] text-[var(--jp-muted)] truncate">
              {adminUser.email}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Cerrar sesión"
            className="p-2 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main workspace */}
      <div className="flex-1 p-5 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
        {toast ? (
          <div
            className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl border text-xs font-bold shadow-2xl ${
              toast.type === "ok"
                ? "bg-emerald-950 border-emerald-500/50 text-emerald-200"
                : "bg-red-950 border-red-500/50 text-red-200"
            }`}
          >
            {toast.text}
          </div>
        ) : null}

        {tab === "resumen" ? (
          <div className="space-y-6">
            <div>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
                Panel de Administración
              </h1>
              <p className="text-xs text-[var(--jp-muted)]">
                Este panel no aparece en ningún menú público. Desde aquí controlas toda la plataforma.
              </p>
            </div>

            {overview ? (
              <>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="jp-card p-4 space-y-1">
                    <span className="text-xs text-[var(--jp-muted)]">
                      Publicaciones
                    </span>
                    <p className="font-display font-extrabold text-3xl text-white">
                      {overview.stats.totalPosts}
                    </p>
                    <p className="text-[11px] text-[var(--jp-muted)] font-mono-code">
                      {overview.stats.totalDownloads.toLocaleString("es-ES")} descargas
                    </p>
                  </div>
                  <div className="jp-card p-4 space-y-1">
                    <span className="text-xs text-[var(--jp-muted)] flex items-center gap-1">
                      <Crown className="w-3.5 h-3.5 text-amber-400" /> Usuarios / VIP
                    </span>
                    <p className="font-display font-extrabold text-3xl text-amber-300">
                      {overview.stats.totalUsers}
                    </p>
                    <p className="text-[11px] text-[var(--jp-muted)]">
                      {overview.stats.vipUsers} VIP · {overview.stats.donorUsers} Donadores
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab("reportes")}
                    className="jp-card p-4 space-y-1 text-left hover:border-red-500/50 cursor-pointer"
                  >
                    <span className="text-xs text-[var(--jp-muted)]">
                      Reportes Pendientes
                    </span>
                    <p className="font-display font-extrabold text-3xl text-red-400">
                      {overview.stats.openReports}
                    </p>
                    <p className="text-[11px] text-[var(--jp-muted)]">
                      Clic para revisar enlaces
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab("mensajes")}
                    className="jp-card p-4 space-y-1 text-left hover:border-sky-500/50 cursor-pointer"
                  >
                    <span className="text-xs text-[var(--jp-muted)]">
                      Mensajes sin Leer
                    </span>
                    <p className="font-display font-extrabold text-3xl text-sky-300">
                      {overview.stats.unreadMessages}
                    </p>
                    <p className="text-[11px] text-[var(--jp-muted)]">
                      {overview.stats.totalCheats} trucos · {overview.stats.totalUpcoming} por subir
                    </p>
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  <div className="jp-card p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display font-bold text-sm text-white">
                        Últimos Reportes
                      </h3>
                      <button
                        type="button"
                        onClick={() => setTab("reportes")}
                        className="text-xs text-[var(--jp-primary)] hover:underline cursor-pointer"
                      >
                        Ver todos
                      </button>
                    </div>
                    {overview.recentReports.length === 0 ? (
                      <p className="text-xs text-[var(--jp-muted)]">
                        Sin reportes recientes.
                      </p>
                    ) : (
                      <div className="space-y-2 text-xs">
                        {overview.recentReports.map((r) => (
                          <div
                            key={r.id}
                            className="p-2.5 rounded-lg bg-black/30 border border-[var(--jp-border)]"
                          >
                            <div className="flex justify-between">
                              <strong className="text-white">{r.postTitle}</strong>
                              <span className="text-[var(--jp-muted)]">
                                {formatDateEs(r.createdAt)}
                              </span>
                            </div>
                            <p className="text-gray-300 line-clamp-1 mt-0.5">
                              {r.message}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="jp-card p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display font-bold text-sm text-white">
                        Últimos Mensajes de Contacto
                      </h3>
                      <button
                        type="button"
                        onClick={() => setTab("mensajes")}
                        className="text-xs text-[var(--jp-primary)] hover:underline cursor-pointer"
                      >
                        Ver todos
                      </button>
                    </div>
                    {overview.recentMessages.length === 0 ? (
                      <p className="text-xs text-[var(--jp-muted)]">
                        Sin mensajes recientes.
                      </p>
                    ) : (
                      <div className="space-y-2 text-xs">
                        {overview.recentMessages.map((m) => (
                          <div
                            key={m.id}
                            className="p-2.5 rounded-lg bg-black/30 border border-[var(--jp-border)]"
                          >
                            <div className="flex justify-between">
                              <strong className="text-white">
                                {m.name}{" "}
                                <span className="text-sky-300 font-normal">
                                  ({m.contact})
                                </span>
                              </strong>
                              <span className="text-[var(--jp-muted)]">
                                {formatDateEs(m.createdAt)}
                              </span>
                            </div>
                            <p className="text-gray-300 line-clamp-1 mt-0.5">
                              {m.message}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {overview.recentTransactions.length > 0 ? (
                  <div className="jp-card p-5 space-y-3">
                    <h3 className="font-display font-bold text-sm text-white">
                      Últimas Donaciones, Suscripciones y Compras
                    </h3>
                    <div className="divide-y divide-[var(--jp-border)] text-xs">
                      {overview.recentTransactions.map((t) => (
                        <div
                          key={t.id}
                          className="py-2 flex flex-wrap justify-between gap-2"
                        >
                          <span>
                            <strong className="text-white">{t.username}</strong> —{" "}
                            <span className="text-gray-300">{t.description}</span>
                          </span>
                          <span className="font-mono-code text-amber-300">
                            {t.amountCents > 0 ? formatCents(t.amountCents) : "Ajuste"}{" "}
                            · {formatDateEs(t.createdAt)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </>
            ) : (
              <p className="text-sm text-[var(--jp-muted)]">Cargando métricas...</p>
            )}
          </div>
        ) : null}

        {tab === "publicaciones" ? (
          <AdminPostsTab
            visitorHosts={settings.visitorHosts}
            premiumHosts={settings.premiumHosts}
            onNotify={notify}
          />
        ) : null}

        {tab === "trucos" ? <AdminCheatsTab onNotify={notify} /> : null}
        {tab === "lista" ? <AdminUpcomingTab onNotify={notify} /> : null}
        {tab === "reportes" ? (
          <AdminReportsTab onNotify={notify} onCountChange={loadOverview} />
        ) : null}
        {tab === "mensajes" ? (
          <AdminMessagesTab onNotify={notify} onCountChange={loadOverview} />
        ) : null}
        {tab === "opiniones" ? <AdminReviewsTab onNotify={notify} /> : null}
        {tab === "pagos" ? <AdminPaymentsTab onNotify={notify} /> : null}
        {tab === "despliegue" ? <AdminDeploymentTab /> : null}
        {tab === "usuarios" ? <AdminUsersTab onNotify={notify} /> : null}
        {tab === "tienda" ? <AdminStoreTab onNotify={notify} /> : null}
        {tab === "enlaces" ? <AdminExternalLinksTab onNotify={notify} /> : null}
        {tab === "paginas" ? <AdminStaticPagesTab onNotify={notify} /> : null}
        {tab === "ajustes" ? (
          <AdminSettingsTab
            initialSettings={settings}
            onSaved={setSettings}
            onNotify={notify}
          />
        ) : null}
      </div>
    </div>
  );
}
