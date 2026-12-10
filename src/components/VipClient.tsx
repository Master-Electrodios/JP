"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Crown,
  Gift,
  Infinity as InfinityIcon,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import type { SafeUser } from "@/lib/auth";
import type { SiteSettingsData } from "@/lib/constants";

export function VipClient({
  settings,
  initialUser,
}: {
  settings: SiteSettingsData;
  initialUser: SafeUser | null;
}) {
  const router = useRouter();
  const [user, setUser] = useState<SafeUser | null>(initialUser);
  const [amountUsd, setAmountUsd] = useState<number>(3);
  const [paymentMethod, setPaymentMethod] = useState<string>("PayPal (Demo)");
  const [busy, setBusy] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const creditsPerDollar = settings.creditsPerDollar || 10;
  const computedCredits = Math.max(1, Math.floor(Number(amountUsd) || 1)) * creditsPerDollar;

  const handleDonate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push("/cuenta?next=/vip");
      return;
    }
    setBusy("donate");
    setFeedback(null);
    try {
      const res = await fetch("/api/vip/donate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amountUsd: Math.max(1, Math.floor(Number(amountUsd) || 1)),
          paymentMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", text: data.error || "Error al donar." });
        return;
      }
      setUser(data.user);
      setFeedback({ type: "ok", text: data.message });
      router.refresh();
    } catch {
      setFeedback({ type: "err", text: "Error de conexión." });
    } finally {
      setBusy(null);
    }
  };

  const handleSubscribe = async (plan: "monthly" | "yearly" | "lifetime") => {
    if (!user) {
      router.push("/cuenta?next=/vip");
      return;
    }
    setBusy(plan);
    setFeedback(null);
    try {
      const res = await fetch("/api/vip/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan, paymentMethod }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: data.error || "Error al activar suscripción.",
        });
        return;
      }
      setUser(data.user);
      setFeedback({ type: "ok", text: data.message });
      router.refresh();
    } catch {
      setFeedback({ type: "err", text: "Error de conexión." });
    } finally {
      setBusy(null);
    }
  };

  const plans = [
    {
      id: "monthly" as const,
      title: "VIP Mensual",
      price: settings.monthlyPriceUsd,
      period: "/ mes",
      badge: "30 días",
      features: settings.monthlyFeatures,
      highlight: false,
    },
    {
      id: "yearly" as const,
      title: "VIP Anual",
      price: settings.yearlyPriceUsd,
      period: "/ año",
      badge: "Más Popular",
      features: settings.yearlyFeatures,
      highlight: true,
    },
    {
      id: "lifetime" as const,
      title: "VIP De por Vida",
      price: settings.lifetimePriceUsd,
      period: "pago único",
      badge: "Para Siempre",
      features: settings.lifetimeFeatures,
      highlight: false,
    },
  ];

  return (
    <div className="space-y-10">
      {/* Status Banner */}
      {user ? (
        <div className="jp-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-amber-500/30 bg-amber-500/[0.04]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300">
              <Crown className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">
                Sesión iniciada como{" "}
                <span className="text-amber-300">{user.username}</span>
              </p>
              <p className="text-xs text-[var(--jp-muted)]">
                {user.isVipActive
                  ? `Tienes VIP activo (${
                      user.vipPlan === "lifetime"
                        ? "De por Vida"
                        : user.vipPlan === "yearly"
                        ? "Anual"
                        : "Mensual"
                    }) con descargas directas ILIMITADAS.`
                  : `Saldo actual: ${user.downloadCredits} créditos de descarga directa.`}
              </p>
            </div>
          </div>
          <Link
            href="/cuenta"
            className="px-4 py-2 rounded-lg border border-[var(--jp-border)] bg-white/5 hover:bg-white/10 text-xs font-semibold text-white whitespace-nowrap"
          >
            Ver mi resumen de actividad →
          </Link>
        </div>
      ) : (
        <div className="jp-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-[var(--jp-primary)]/40">
          <p className="text-sm text-gray-200">
            Para acreditar tus donaciones o activar tu plan VIP necesitas crear una cuenta gratuita y así guardar tu historial de actividades y descargas.
          </p>
          <Link
            href="/cuenta?next=/vip"
            className="jp-btn-primary px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap"
          >
            Crear Cuenta / Iniciar Sesión
          </Link>
        </div>
      )}

      {feedback ? (
        <div
          className={`p-4 rounded-xl border text-sm font-medium ${
            feedback.type === "ok"
              ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-200"
              : "bg-red-500/10 border-red-500/40 text-red-200"
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      {/* Donation Calculator ($1 = 10 games) */}
      <section className="jp-card overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-7 p-6 sm:p-8 space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
            <Gift className="w-3.5 h-3.5" />
            <span>Donación por Créditos · $1 USD = {creditsPerDollar} Juegos</span>
          </div>

          <div className="space-y-2">
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
              Hazte Donador y Descarga Directo
            </h2>
            <p className="text-sm text-[var(--jp-muted)] leading-relaxed">
              Por cada <strong className="text-white">$1 USD</strong> de donación
              podrás descargar hasta{" "}
              <strong className="text-emerald-300">
                {creditsPerDollar} juegos o programas
              </strong>{" "}
              con enlaces directos sin publicidad (Mediafire, Pixeldrain, Gofile,
              MegaUP, Google Drive, Rapidgator, Blomp). Los créditos no vencen.
            </p>
          </div>

          <form onSubmit={handleDonate} className="space-y-4 pt-2">
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3, 5, 10, 20].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmountUsd(preset)}
                  className={`px-4 py-2 rounded-lg text-sm font-mono-code font-bold border transition-colors cursor-pointer ${
                    amountUsd === preset
                      ? "bg-emerald-500 border-emerald-400 text-black"
                      : "bg-black/40 border-[var(--jp-border)] text-white hover:border-emerald-500/50"
                  }`}
                >
                  ${preset}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">
                  Monto personalizado (USD)
                </label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  step={1}
                  value={amountUsd}
                  onChange={(e) => setAmountUsd(Math.max(1, Number(e.target.value) || 1))}
                  className="jp-input w-full px-3.5 py-2.5 text-sm font-mono-code"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">
                  Método de pago (modo demostración)
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="jp-input w-full px-3.5 py-2.5 text-sm"
                >
                  <option value="PayPal (Demo)">PayPal (Activación demo)</option>
                  <option value="USDT / Crypto (Demo)">USDT / Crypto (Activación demo)</option>
                  <option value="Tarjeta (Demo)">Tarjeta (Activación demo)</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={busy !== null}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-sm transition-colors cursor-pointer disabled:opacity-50"
            >
              <Zap className="w-4 h-4" />
              <span>
                {busy === "donate"
                  ? "Procesando..."
                  : user
                  ? `Donar $${Math.max(1, Math.floor(amountUsd))} USD y recibir ${computedCredits} descargas`
                  : "Iniciar sesión para donar"}
              </span>
            </button>
          </form>
        </div>

        <div className="lg:col-span-5 p-6 sm:p-8 bg-black/35 border-t lg:border-t-0 lg:border-l border-[var(--jp-border)] flex flex-col justify-center items-center text-center space-y-3">
          <span className="text-xs uppercase tracking-widest text-[var(--jp-muted)] font-semibold">
            Recibirás en tu cuenta
          </span>
          <div className="font-display font-extrabold text-6xl text-emerald-400">
            {computedCredits}
          </div>
          <p className="text-base font-bold text-white">
            Juegos / Programas con Link Directo
          </p>
          <p className="text-xs text-[var(--jp-muted)] max-w-xs leading-relaxed">
            Al desbloquear una publicación puedes usar cualquiera de sus espejos directos sin volver a gastar créditos.
          </p>
        </div>
      </section>

      {/* VIP Unlimited Subscription Plans */}
      <section className="space-y-6">
        <div className="text-center space-y-2 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-400">
            <InfinityIcon className="w-4 h-4" />
            <span>Descargas Ilimitadas</span>
          </div>
          <h2 className="font-display font-extrabold text-3xl text-white">
            Planes de Suscripción VIP
          </h2>
          <p className="text-sm text-[var(--jp-muted)]">
            Los enlaces directos para usuarios VIP son completamente ilimitados durante toda la vigencia de tu plan.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`jp-card p-6 flex flex-col justify-between space-y-6 relative ${
                plan.highlight
                  ? "border-amber-400/70 shadow-xl shadow-amber-500/10"
                  : ""
              }`}
              style={
                plan.highlight
                  ? {
                      background:
                        "linear-gradient(180deg, rgba(245,158,11,0.10) 0%, var(--jp-surface) 45%)",
                    }
                  : undefined
              }
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      plan.highlight
                        ? "bg-amber-400 text-black"
                        : "bg-white/10 text-amber-200"
                    }`}
                  >
                    {plan.badge}
                  </span>
                  <Crown className="w-5 h-5 text-amber-400" />
                </div>

                <div>
                  <h3 className="font-display font-bold text-xl text-white">
                    {plan.title}
                  </h3>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="font-display font-extrabold text-4xl text-white">
                      {settings.currencySymbol}
                      {Number(plan.price).toFixed(2)}
                    </span>
                    <span className="text-xs text-[var(--jp-muted)] font-mono-code">
                      USD {plan.period}
                    </span>
                  </div>
                </div>

                <ul className="space-y-2.5 pt-2 border-t border-[var(--jp-border)] text-xs sm:text-sm text-gray-300">
                  {plan.features.map((feat, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                disabled={busy !== null}
                onClick={() => handleSubscribe(plan.id)}
                className={`w-full py-3 rounded-xl text-sm font-extrabold transition-colors cursor-pointer disabled:opacity-50 ${
                  plan.highlight
                    ? "jp-btn-vip"
                    : "bg-white/10 hover:bg-white/20 text-white border border-[var(--jp-border)]"
                }`}
              >
                {busy === plan.id
                  ? "Activando..."
                  : user?.isVipActive && user.vipPlan === plan.id
                  ? "Plan Activo (Extender)"
                  : `Activar ${plan.title}`}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Host Comparison */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="jp-card p-6 space-y-3">
          <h3 className="font-display font-bold text-lg text-white flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[var(--jp-muted)]" />
            <span>Servidores para Visitantes (Gratis)</span>
          </h3>
          <p className="text-xs text-[var(--jp-muted)]">
            Disponibles para todos los visitantes sin registro. Pueden incluir límites de descarga o publicidad.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            {settings.visitorHosts.map((h) => (
              <span
                key={h}
                className="px-3 py-1 rounded-lg bg-white/5 border border-[var(--jp-border)] text-xs font-mono-code text-gray-300"
              >
                {h}
              </span>
            ))}
          </div>
        </div>

        <div className="jp-card p-6 space-y-3 border-amber-500/35">
          <h3 className="font-display font-bold text-lg text-amber-300 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <span>Servidores Directos (Donador & VIP)</span>
          </h3>
          <p className="text-xs text-[var(--jp-muted)]">
            Enlaces directos, máxima velocidad y sin acortadores ni publicidad molesta.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            {settings.premiumHosts.map((h) => (
              <span
                key={h}
                className="px-3 py-1 rounded-lg bg-amber-500/15 border border-amber-500/35 text-xs font-mono-code font-semibold text-amber-200"
              >
                {h}
              </span>
            ))}
          </div>
        </div>
      </section>

      <div className="jp-card p-5 text-xs text-[var(--jp-muted)] leading-relaxed">
        <strong className="text-white">Información de pagos:</strong>{" "}
        {settings.paymentInstructions}
      </div>
    </div>
  );
}
