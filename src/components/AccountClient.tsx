"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Crown,
  Download,
  ExternalLink,
  History,
  LogIn,
  LogOut,
  Receipt,
  Settings,
  ShoppingBag,
  UserPlus,
  Wallet,
} from "lucide-react";
import type { SafeUser } from "@/lib/auth";
import { formatCents, formatDateEs } from "@/lib/utils";

interface DownloadLogItem {
  id: number;
  postTitle: string;
  postSlug: string;
  hostName: string;
  tier: string;
  creditSpent: number;
  createdAt: string;
}

interface TransactionItem {
  id: number;
  kind: string;
  plan: string | null;
  amountCents: number;
  creditsAdded: number;
  description: string;
  referenceCode: string | null;
  status: string;
  createdAt: string;
}

interface StoreOrderItem {
  id: number;
  itemId: number;
  itemTitle: string;
  amountCents: number;
  status: string;
  createdAt: string;
}

export function AccountClient({
  initialUser,
  downloads,
  transactions,
  orders,
  nextPath,
  creditsPerDollar,
}: {
  initialUser: SafeUser | null;
  downloads: DownloadLogItem[];
  transactions: TransactionItem[];
  orders: StoreOrderItem[];
  nextPath?: string;
  creditsPerDollar: number;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [identifier, setIdentifier] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"descargas" | "transacciones" | "compras">("descargas");
  const [storeUrls, setStoreUrls] = useState<Record<number, string>>({});

  const safeRedirect =
    nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
      ? nextPath
      : "/cuenta";

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { identifier, password }
          : { username, email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo autenticar.");
        return;
      }
      router.push(safeRedirect);
      router.refresh();
    } catch {
      setError("Error de conexión.");
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    setBusy(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.refresh();
    setBusy(false);
  };

  const handleDownloadStoreItem = async (itemId: number) => {
    const res = await fetch(`/api/store/download/${itemId}`, { method: "POST" });
    const data = await res.json();
    if (res.ok && data.url) {
      setStoreUrls((prev) => ({ ...prev, [itemId]: data.url }));
    }
  };

  if (!initialUser) {
    return (
      <div className="max-w-md mx-auto jp-card p-6 sm:p-8 space-y-6">
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-black/40 border border-[var(--jp-border)]">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`py-2 rounded-lg text-sm font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              mode === "login"
                ? "bg-[var(--jp-primary)] text-white"
                : "text-[var(--jp-muted)] hover:text-white"
            }`}
          >
            <LogIn className="w-4 h-4" />
            <span>Iniciar Sesión</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
            }}
            className={`py-2 rounded-lg text-sm font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              mode === "register"
                ? "bg-[var(--jp-primary)] text-white"
                : "text-[var(--jp-muted)] hover:text-white"
            }`}
          >
            <UserPlus className="w-4 h-4" />
            <span>Crear Cuenta</span>
          </button>
        </div>

        <div className="space-y-1 text-center">
          <h1 className="font-display font-bold text-2xl text-white">
            {mode === "login" ? "Bienvenido de vuelta" : "Cuenta Donador / VIP"}
          </h1>
          <p className="text-xs text-[var(--jp-muted)]">
            {mode === "login"
              ? "Accede a tus créditos de descarga directa, plan VIP e historial."
              : `Regístrate gratis para gestionar donaciones ($1 = ${creditsPerDollar} juegos) y planes VIP.`}
          </p>
        </div>

        <form onSubmit={handleAuthSubmit} className="space-y-4">
          {mode === "login" ? (
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">
                Correo electrónico o usuario
              </label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="tu@correo.com"
                className="jp-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">
                  Nombre de usuario
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Ej. GamerPro"
                  className="jp-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">
                  Correo electrónico
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@correo.com"
                  className="jp-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Contraseña
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="jp-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          {error ? (
            <p className="text-xs p-3 rounded-lg bg-red-500/10 border border-red-500/35 text-red-300">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={busy}
            className="jp-btn-primary w-full py-3 rounded-xl text-sm font-bold cursor-pointer disabled:opacity-50"
          >
            {busy
              ? "Procesando..."
              : mode === "login"
              ? "Entrar a mi Cuenta"
              : "Crear mi Cuenta"}
          </button>
        </form>
      </div>
    );
  }

  const roleLabel =
    initialUser.role === "admin"
      ? "Administrador"
      : initialUser.isVipActive
      ? "Usuario VIP"
      : initialUser.role === "donor"
      ? "Donador"
      : "Miembro Registrado";

  return (
    <div className="space-y-8">
      {/* User Header */}
      <div className="jp-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
              Hola, {initialUser.username}
            </h1>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                initialUser.isVipActive
                  ? "bg-amber-500/20 text-amber-300 border border-amber-400/40"
                  : initialUser.role === "donor"
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40"
                  : "bg-white/10 text-gray-300"
              }`}
            >
              {roleLabel}
            </span>
          </div>
          <p className="text-xs text-[var(--jp-muted)]">
            {initialUser.email} · Miembro desde {formatDateEs(initialUser.createdAt)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {initialUser.role === "admin" ? (
            <Link
              href="/panel-secreto"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--jp-primary)] text-white text-xs font-bold"
            >
              <Settings className="w-4 h-4" />
              <span>Abrir Panel de Control</span>
            </Link>
          ) : null}
          <Link
            href="/vip"
            className="jp-btn-vip inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold"
          >
            <Crown className="w-4 h-4" />
            <span>Donar / VIP</span>
          </Link>
          <button
            type="button"
            disabled={busy}
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--jp-border)] text-xs font-semibold text-gray-300 hover:text-white hover:bg-white/5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </div>

      {/* Activity Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="jp-card p-5 space-y-1">
          <span className="text-xs text-[var(--jp-muted)] flex items-center gap-1.5">
            <Crown className="w-4 h-4 text-amber-400" /> Estado VIP
          </span>
          <p className="font-display font-bold text-xl text-white">
            {initialUser.isVipActive
              ? initialUser.vipPlan === "lifetime"
                ? "De por Vida"
                : initialUser.vipPlan === "yearly"
                ? "Plan Anual"
                : "Plan Mensual"
              : "Sin plan VIP"}
          </p>
          <p className="text-[11px] text-[var(--jp-muted)]">
            {initialUser.isVipActive
              ? initialUser.vipExpiresAt
                ? `Vence: ${formatDateEs(initialUser.vipExpiresAt)}`
                : "Acceso ilimitado permanente"
              : "Suscríbete para links ilimitados"}
          </p>
        </div>

        <div className="jp-card p-5 space-y-1">
          <span className="text-xs text-[var(--jp-muted)] flex items-center gap-1.5">
            <Download className="w-4 h-4 text-emerald-400" /> Descargas Directas
          </span>
          <p className="font-display font-bold text-2xl text-emerald-300 font-mono-code">
            {initialUser.isVipActive ? "∞" : initialUser.downloadCredits}
          </p>
          <p className="text-[11px] text-[var(--jp-muted)]">
            {initialUser.isVipActive
              ? "Sin límite de descargas"
              : `Créditos disponibles ($1 = ${creditsPerDollar})`}
          </p>
        </div>

        <div className="jp-card p-5 space-y-1">
          <span className="text-xs text-[var(--jp-muted)] flex items-center gap-1.5">
            <Wallet className="w-4 h-4 text-sky-400" /> Total Aportado
          </span>
          <p className="font-display font-bold text-2xl text-white font-mono-code">
            {formatCents(initialUser.totalDonatedCents)}
          </p>
          <p className="text-[11px] text-[var(--jp-muted)]">
            {transactions.length} movimientos registrados
          </p>
        </div>

        <div className="jp-card p-5 space-y-1">
          <span className="text-xs text-[var(--jp-muted)] flex items-center gap-1.5">
            <History className="w-4 h-4 text-[var(--jp-primary)]" /> Actividad Total
          </span>
          <p className="font-display font-bold text-2xl text-white font-mono-code">
            {downloads.length}
          </p>
          <p className="text-[11px] text-[var(--jp-muted)]">
            Descargas · {orders.length} compras en tienda
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="jp-card overflow-hidden">
        <div className="flex border-b border-[var(--jp-border)] bg-black/25 px-2 pt-2 gap-1 overflow-x-auto">
          {[
            { id: "descargas", label: `Historial de Descargas (${downloads.length})`, icon: Download },
            { id: "transacciones", label: `Solicitudes y Pagos (${transactions.length})`, icon: Receipt },
            { id: "compras", label: `Compras en Tienda (${orders.length})`, icon: ShoppingBag },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() =>
                  setTab(t.id as "descargas" | "transacciones" | "compras")
                }
                className={`inline-flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-semibold border-b-2 whitespace-nowrap cursor-pointer ${
                  active
                    ? "border-[var(--jp-primary)] text-white"
                    : "border-transparent text-[var(--jp-muted)] hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <div className="overflow-x-auto">
          {tab === "descargas" ? (
            downloads.length === 0 ? (
              <p className="p-10 text-center text-sm text-[var(--jp-muted)]">
                Aún no has realizado descargas con tu cuenta.
              </p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="text-[11px] uppercase text-[var(--jp-muted)] border-b border-[var(--jp-border)] bg-black/20">
                  <tr>
                    <th className="py-2.5 px-4">Publicación</th>
                    <th className="py-2.5 px-4">Servidor</th>
                    <th className="py-2.5 px-4">Tipo</th>
                    <th className="py-2.5 px-4">Crédito</th>
                    <th className="py-2.5 px-4">Fecha</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--jp-border)]">
                  {downloads.map((d) => (
                    <tr key={d.id} className="hover:bg-white/[0.02]">
                      <td className="py-3 px-4 font-semibold text-white">
                        {d.postSlug ? (
                          <Link
                            href={`/publicacion/${d.postSlug}`}
                            className="hover:text-[var(--jp-primary-hover)] hover:underline"
                          >
                            {d.postTitle}
                          </Link>
                        ) : (
                          d.postTitle
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono-code text-xs text-gray-300">
                        {d.hostName}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                            d.tier === "premium"
                              ? "bg-amber-500/20 text-amber-300"
                              : "bg-white/10 text-gray-300"
                          }`}
                        >
                          {d.tier === "premium" ? "Directo VIP/Donador" : "Visitante"}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono-code text-xs text-gray-300">
                        {d.creditSpent > 0 ? `-${d.creditSpent}` : "0 (Gratis/VIP)"}
                      </td>
                      <td className="py-3 px-4 text-xs text-[var(--jp-muted)]">
                        {formatDateEs(d.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          ) : null}

          {tab === "transacciones" ? (
            transactions.length === 0 ? (
              <p className="p-10 text-center text-sm text-[var(--jp-muted)]">
                No tienes donaciones ni suscripciones registradas todavía.
              </p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="text-[11px] uppercase text-[var(--jp-muted)] border-b border-[var(--jp-border)] bg-black/20">
                  <tr>
                    <th className="py-2.5 px-4">Detalle</th>
                    <th className="py-2.5 px-4">Referencia</th>
                    <th className="py-2.5 px-4">Monto</th>
                    <th className="py-2.5 px-4">Créditos</th>
                    <th className="py-2.5 px-4">Fecha</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--jp-border)]">
                  {transactions.map((t) => (
                    <tr key={t.id} className="hover:bg-white/[0.02]">
                      <td className="py-3 px-4 text-white font-medium">
                        {t.description}<small className="block mt-1 text-xs text-[var(--jp-muted)]">{t.status === "pending" ? "Pendiente de verificación" : t.status === "rejected" ? "Rechazado" : "Confirmado"}</small>
                      </td>
                      <td className="py-3 px-4 font-mono-code text-xs text-[var(--jp-muted)]">
                        {t.referenceCode || "—"}
                      </td>
                      <td className="py-3 px-4 font-mono-code text-xs text-amber-300">
                        {t.amountCents > 0 ? formatCents(t.amountCents) : "—"}
                      </td>
                      <td className="py-3 px-4 font-mono-code text-xs text-emerald-300">
                        {t.status !== "completed" ? "Sin acreditar" : t.creditsAdded > 0 ? `+${t.creditsAdded}` : t.plan ? "Ilimitado" : "—"}
                      </td>
                      <td className="py-3 px-4 text-xs text-[var(--jp-muted)]">
                        {formatDateEs(t.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          ) : null}

          {tab === "compras" ? (
            orders.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <p className="text-sm text-[var(--jp-muted)]">
                  Aún no has adquirido archivos en la Tienda Virtual.
                </p>
                <Link
                  href="/tienda"
                  className="inline-block text-xs font-semibold text-[var(--jp-primary)] hover:underline"
                >
                  Explorar Tienda →
                </Link>
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="text-[11px] uppercase text-[var(--jp-muted)] border-b border-[var(--jp-border)] bg-black/20">
                  <tr>
                    <th className="py-2.5 px-4">Archivo</th>
                    <th className="py-2.5 px-4">Precio</th>
                    <th className="py-2.5 px-4">Fecha</th>
                    <th className="py-2.5 px-4 text-right">Descarga</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--jp-border)]">
                  {orders.map((o) => (
                    <tr key={o.id} className="hover:bg-white/[0.02]">
                      <td className="py-3 px-4 font-semibold text-white">
                        {o.itemTitle}
                      </td>
                      <td className="py-3 px-4 font-mono-code text-xs text-amber-300">
                        {formatCents(o.amountCents)}
                      </td>
                      <td className="py-3 px-4 text-xs text-[var(--jp-muted)]">
                        {formatDateEs(o.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {storeUrls[o.itemId] ? (
                          <a
                            href={storeUrls[o.itemId]}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-500 text-black text-xs font-bold"
                          >
                            Abrir enlace <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleDownloadStoreItem(o.itemId)}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer"
                          >
                            <Download className="w-3 h-3" /> Obtener link
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          ) : null}
        </div>
      </div>
    </div>
  );
}
