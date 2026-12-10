"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw, Save, Upload } from "lucide-react";
import type { NavVisibilityConfig, SiteSettingsData } from "@/lib/constants";

const NAV_KEYS: Array<{ key: keyof NavVisibilityConfig; defaultName: string }> = [
  { key: "juegos-windows", defaultName: "Juegos para Windows" },
  { key: "juegos-android", defaultName: "Juegos para Android" },
  { key: "navegador", defaultName: "Jugar desde el Navegador" },
  { key: "programas-windows", defaultName: "Programas para Windows" },
  { key: "programas-linux", defaultName: "Programas para Linux" },
  { key: "aplicaciones-android", defaultName: "Aplicaciones para Android" },
  { key: "sistemas-operativos", defaultName: "Sistemas Operativos" },
  { key: "trucos", defaultName: "Trucos de Juegos" },
  { key: "lista", defaultName: "Lista de Juegos" },
  { key: "tienda", defaultName: "Tienda" },
  { key: "vip", defaultName: "VIP / Donar" },
  { key: "enlaces", defaultName: "Enlaces" },
  { key: "contacto", defaultName: "Contacto" },
];

export function AdminSettingsTab({
  initialSettings,
  onSaved,
  onNotify,
}: {
  initialSettings: SiteSettingsData;
  onSaved: (next: SiteSettingsData) => void;
  onNotify: (msg: string, type?: "ok" | "err") => void;
}) {
  const router = useRouter();
  const [form, setForm] = useState<SiteSettingsData>(initialSettings);
  const [subTab, setSubTab] = useState<
    "identidad" | "tema" | "menu" | "vip" | "footer" | "avanzado"
  >("identidad");
  const [saving, setSaving] = useState(false);

  const handleSave = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || "Error guardando ajustes.", "err");
        return;
      }
      setForm(data.settings);
      onSaved(data.settings);
      onNotify("Personalización guardada y aplicada en toda la web.");
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (!confirm("¿Restaurar todos los ajustes visuales y textos por defecto?"))
      return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resetDefaults: true }),
      });
      const data = await res.json();
      if (res.ok) {
        setForm(data.settings);
        onSaved(data.settings);
        onNotify("Valores por defecto restaurados.");
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  const uploadAsset = async (file: File, field: "logoUrl" | "heroImageUrl") => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (res.ok && data.url) {
      setForm((f) => ({ ...f, [field]: data.url }));
      onNotify("Imagen subida.");
    } else {
      onNotify(data.error || "Error al subir.", "err");
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-2xl text-white">
            Personalización Total del Sitio
          </h2>
          <p className="text-xs text-[var(--jp-muted)]">
            Edita nombre, lema, colores, tipografía, menú, banners, precios VIP, servidores, textos, footer y CSS personalizado.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--jp-border)] text-xs text-gray-300 hover:text-white cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Restaurar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="jp-btn-primary inline-flex items-center gap-1.5 px-5 py-2 rounded-lg text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? "Guardando..." : "Guardar Todo"}</span>
          </button>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[var(--jp-border)] pb-3">
        {[
          { id: "identidad", label: "Identidad y Portada" },
          { id: "tema", label: "Colores y Tipografía" },
          { id: "menu", label: "Menú y Secciones" },
          { id: "vip", label: "VIP, Donaciones y Hosts" },
          { id: "footer", label: "Footer, Redes y Textos" },
          { id: "avanzado", label: "Mantenimiento y CSS" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id as typeof subTab)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              subTab === t.id
                ? "bg-[var(--jp-primary)] text-white"
                : "bg-white/5 text-[var(--jp-muted)] hover:text-white"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === "identidad" ? (
        <div className="jp-card p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Nombre de la página
            </label>
            <input
              type="text"
              value={form.siteName}
              onChange={(e) => setForm({ ...form, siteName: e.target.value })}
              className="jp-input w-full px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Lema de la página
            </label>
            <input
              type="text"
              value={form.slogan}
              onChange={(e) => setForm({ ...form, slogan: e.target.value })}
              className="jp-input w-full px-3 py-2 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Meta descripción SEO
            </label>
            <textarea
              rows={2}
              value={form.metaDescription}
              onChange={(e) =>
                setForm({ ...form, metaDescription: e.target.value })
              }
              className="jp-input w-full px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Logo URL (vacío usa el emblema integrado)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={form.logoUrl}
                onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                className="jp-input flex-1 px-3 py-2 text-xs font-mono-code"
              />
              <label className="inline-flex items-center px-3 rounded-lg bg-white/10 text-xs text-white cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadAsset(f, "logoUrl");
                  }}
                />
              </label>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Imagen de fondo Hero
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={form.heroImageUrl}
                onChange={(e) =>
                  setForm({ ...form, heroImageUrl: e.target.value })
                }
                className="jp-input flex-1 px-3 py-2 text-xs font-mono-code"
              />
              <label className="inline-flex items-center px-3 rounded-lg bg-white/10 text-xs text-white cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadAsset(f, "heroImageUrl");
                  }}
                />
              </label>
            </div>
          </div>

          <div className="md:col-span-2 pt-3 border-t border-[var(--jp-border)] flex flex-wrap gap-5 text-xs text-white">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.showAnnouncement}
                onChange={(e) =>
                  setForm({ ...form, showAnnouncement: e.target.checked })
                }
                className="accent-[var(--jp-primary)]"
              />
              Mostrar barra de anuncio superior
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.showHero}
                onChange={(e) =>
                  setForm({ ...form, showHero: e.target.checked })
                }
                className="accent-[var(--jp-primary)]"
              />
              Mostrar Banner Hero en Inicio
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.showQuickFeatures}
                onChange={(e) =>
                  setForm({ ...form, showQuickFeatures: e.target.checked })
                }
                className="accent-[var(--jp-primary)]"
              />
              Mostrar tarjetas rápidas inferiores
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Texto de la barra de anuncio
            </label>
            <input
              type="text"
              value={form.announcementText}
              onChange={(e) =>
                setForm({ ...form, announcementText: e.target.value })
              }
              className="jp-input w-full px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Enlace de la barra de anuncio
            </label>
            <input
              type="text"
              value={form.announcementLink}
              onChange={(e) =>
                setForm({ ...form, announcementLink: e.target.value })
              }
              className="jp-input w-full px-3 py-2 text-xs font-mono-code"
            />
          </div>

          <div>
            <label className="block text-xs text-gray-300 mb-1">
              Insignia Hero
            </label>
            <input
              type="text"
              value={form.heroBadge}
              onChange={(e) => setForm({ ...form, heroBadge: e.target.value })}
              className="jp-input w-full px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-300 mb-1">
              Título Hero
            </label>
            <input
              type="text"
              value={form.heroTitle}
              onChange={(e) => setForm({ ...form, heroTitle: e.target.value })}
              className="jp-input w-full px-3 py-2 text-xs"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs text-gray-300 mb-1">
              Subtítulo Hero
            </label>
            <textarea
              rows={2}
              value={form.heroSubtitle}
              onChange={(e) =>
                setForm({ ...form, heroSubtitle: e.target.value })
              }
              className="jp-input w-full px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-300 mb-1">
              Botón principal Hero
            </label>
            <input
              type="text"
              value={form.heroPrimaryCta}
              onChange={(e) =>
                setForm({ ...form, heroPrimaryCta: e.target.value })
              }
              className="jp-input w-full px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-300 mb-1">
              Botón secundario Hero
            </label>
            <input
              type="text"
              value={form.heroSecondaryCta}
              onChange={(e) =>
                setForm({ ...form, heroSecondaryCta: e.target.value })
              }
              className="jp-input w-full px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-300 mb-1">
              Título sección Destacados
            </label>
            <input
              type="text"
              value={form.featuredSectionTitle}
              onChange={(e) =>
                setForm({ ...form, featuredSectionTitle: e.target.value })
              }
              className="jp-input w-full px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-300 mb-1">
              Título sección Últimas Publicaciones
            </label>
            <input
              type="text"
              value={form.latestSectionTitle}
              onChange={(e) =>
                setForm({ ...form, latestSectionTitle: e.target.value })
              }
              className="jp-input w-full px-3 py-2 text-xs"
            />
          </div>
        </div>
      ) : null}

      {subTab === "tema" ? (
        <div className="jp-card p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {[
              { key: "primaryColor", label: "Color Principal (Acento)" },
              { key: "primaryHoverColor", label: "Color Principal (Hover)" },
              { key: "vipColor", label: "Color VIP / Dorado" },
              { key: "bgColor", label: "Fondo Base" },
              { key: "surfaceColor", label: "Fondo de Tarjetas" },
              { key: "surfaceHoverColor", label: "Fondo Tarjeta (Hover)" },
              { key: "borderColor", label: "Color de Bordes" },
              { key: "textColor", label: "Texto Principal" },
              { key: "mutedTextColor", label: "Texto Secundario" },
            ].map((c) => {
              const val = form[c.key as keyof SiteSettingsData] as string;
              return (
                <div key={c.key}>
                  <label className="block text-xs text-gray-300 mb-1">
                    {c.label}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={val}
                      onChange={(e) =>
                        setForm({ ...form, [c.key]: e.target.value })
                      }
                      className="w-10 h-9 rounded border border-[var(--jp-border)] bg-transparent cursor-pointer"
                    />
                    <input
                      type="text"
                      value={val}
                      onChange={(e) =>
                        setForm({ ...form, [c.key]: e.target.value })
                      }
                      className="jp-input flex-1 px-3 py-1.5 text-xs font-mono-code"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-[var(--jp-border)]">
            <div>
              <label className="block text-xs text-gray-300 mb-1">
                Tipografía de títulos
              </label>
              <select
                value={form.fontFamily}
                onChange={(e) =>
                  setForm({
                    ...form,
                    fontFamily: e.target.value as SiteSettingsData["fontFamily"],
                  })
                }
                className="jp-input w-full px-3 py-2 text-xs"
              >
                <option value="space-grotesk">Space Grotesk (Gaming Moderno)</option>
                <option value="inter">Inter (Limpia y Minimalista)</option>
                <option value="system">Fuente del Sistema</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-300 mb-1">
                Redondeo de tarjetas
              </label>
              <select
                value={form.cardRadius}
                onChange={(e) =>
                  setForm({
                    ...form,
                    cardRadius: e.target.value as SiteSettingsData["cardRadius"],
                  })
                }
                className="jp-input w-full px-3 py-2 text-xs"
              >
                <option value="md">Sutil (6px)</option>
                <option value="lg">Medio (8px)</option>
                <option value="xl">Moderno (12px)</option>
                <option value="2xl">Suave (16px)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-300 mb-1">
                Publicaciones en portada
              </label>
              <input
                type="number"
                min={4}
                max={48}
                value={form.postsPerPage}
                onChange={(e) =>
                  setForm({
                    ...form,
                    postsPerPage: Number(e.target.value) || 12,
                  })
                }
                className="jp-input w-full px-3 py-2 text-xs font-mono-code"
              />
            </div>
          </div>
        </div>
      ) : null}

      {subTab === "menu" ? (
        <div className="jp-card p-5 space-y-3">
          <p className="text-xs text-[var(--jp-muted)]">
            Activa, oculta o renombra cualquier elemento de la barra de navegación y categorías.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {NAV_KEYS.map((item) => (
              <div
                key={item.key}
                className="flex items-center gap-3 p-3 rounded-lg bg-black/25 border border-[var(--jp-border)]"
              >
                <input
                  type="checkbox"
                  checked={Boolean(form.navVisibility[item.key])}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      navVisibility: {
                        ...form.navVisibility,
                        [item.key]: e.target.checked,
                      },
                    })
                  }
                  className="w-4 h-4 accent-[var(--jp-primary)]"
                />
                <div className="flex-1">
                  <p className="text-[11px] text-[var(--jp-muted)]">
                    {item.defaultName}
                  </p>
                  <input
                    type="text"
                    value={form.navLabels[item.key] ?? item.defaultName}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        navLabels: {
                          ...form.navLabels,
                          [item.key]: e.target.value,
                        },
                      })
                    }
                    className="jp-input w-full px-2.5 py-1 text-xs mt-1"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {subTab === "vip" ? (
        <div className="jp-card p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Juegos con link directo por cada $1 USD donado
            </label>
            <input
              type="number"
              min={1}
              max={1000}
              value={form.creditsPerDollar}
              onChange={(e) =>
                setForm({
                  ...form,
                  creditsPerDollar: Number(e.target.value) || 10,
                })
              }
              className="jp-input w-full px-3 py-2 text-sm font-mono-code"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Símbolo de moneda
            </label>
            <input
              type="text"
              value={form.currencySymbol}
              onChange={(e) =>
                setForm({ ...form, currencySymbol: e.target.value })
              }
              className="jp-input w-full px-3 py-2 text-sm font-mono-code"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-300 mb-1">
              Precio VIP Mensual (USD)
            </label>
            <input
              type="number"
              step="0.01"
              value={form.monthlyPriceUsd}
              onChange={(e) =>
                setForm({
                  ...form,
                  monthlyPriceUsd: Number(e.target.value) || 4.99,
                })
              }
              className="jp-input w-full px-3 py-2 text-sm font-mono-code"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-300 mb-1">
              Precio VIP Anual (USD)
            </label>
            <input
              type="number"
              step="0.01"
              value={form.yearlyPriceUsd}
              onChange={(e) =>
                setForm({
                  ...form,
                  yearlyPriceUsd: Number(e.target.value) || 34.99,
                })
              }
              className="jp-input w-full px-3 py-2 text-sm font-mono-code"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-300 mb-1">
              Precio VIP De por Vida (USD)
            </label>
            <input
              type="number"
              step="0.01"
              value={form.lifetimePriceUsd}
              onChange={(e) =>
                setForm({
                  ...form,
                  lifetimePriceUsd: Number(e.target.value) || 79.99,
                })
              }
              className="jp-input w-full px-3 py-2 text-sm font-mono-code"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs text-gray-300 mb-1">
              Servidores Visitante (separados por coma)
            </label>
            <input
              type="text"
              value={form.visitorHosts.join(", ")}
              onChange={(e) =>
                setForm({
                  ...form,
                  visitorHosts: e.target.value
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              className="jp-input w-full px-3 py-2 text-xs font-mono-code"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs text-gray-300 mb-1">
              Servidores VIP / Donador Directos (separados por coma)
            </label>
            <input
              type="text"
              value={form.premiumHosts.join(", ")}
              onChange={(e) =>
                setForm({
                  ...form,
                  premiumHosts: e.target.value
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              className="jp-input w-full px-3 py-2 text-xs font-mono-code"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-300 mb-1">
              Título caja Links Visitante
            </label>
            <input
              type="text"
              value={form.visitorLinksLabel}
              onChange={(e) =>
                setForm({ ...form, visitorLinksLabel: e.target.value })
              }
              className="jp-input w-full px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-300 mb-1">
              Título caja Links VIP/Donador
            </label>
            <input
              type="text"
              value={form.premiumLinksLabel}
              onChange={(e) =>
                setForm({ ...form, premiumLinksLabel: e.target.value })
              }
              className="jp-input w-full px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-300 mb-1">
              Nota explicativa Links Visitante
            </label>
            <textarea
              rows={2}
              value={form.visitorLinksNote}
              onChange={(e) =>
                setForm({ ...form, visitorLinksNote: e.target.value })
              }
              className="jp-input w-full px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-300 mb-1">
              Nota explicativa Links VIP/Donador
            </label>
            <textarea
              rows={2}
              value={form.premiumLinksNote}
              onChange={(e) =>
                setForm({ ...form, premiumLinksNote: e.target.value })
              }
              className="jp-input w-full px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-300 mb-1">
              Beneficios VIP Mensual (uno por línea)
            </label>
            <textarea
              rows={3}
              value={form.monthlyFeatures.join("\n")}
              onChange={(e) =>
                setForm({
                  ...form,
                  monthlyFeatures: e.target.value.split("\n").map((s) => s.trim()).filter(Boolean),
                })
              }
              className="jp-input w-full px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-300 mb-1">
              Beneficios VIP Anual (uno por línea)
            </label>
            <textarea
              rows={3}
              value={form.yearlyFeatures.join("\n")}
              onChange={(e) =>
                setForm({
                  ...form,
                  yearlyFeatures: e.target.value.split("\n").map((s) => s.trim()).filter(Boolean),
                })
              }
              className="jp-input w-full px-3 py-2 text-xs"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs text-gray-300 mb-1">
              Beneficios VIP De por Vida (uno por línea)
            </label>
            <textarea
              rows={3}
              value={form.lifetimeFeatures.join("\n")}
              onChange={(e) =>
                setForm({
                  ...form,
                  lifetimeFeatures: e.target.value.split("\n").map((s) => s.trim()).filter(Boolean),
                })
              }
              className="jp-input w-full px-3 py-2 text-xs"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs text-gray-300 mb-1">
              Instrucciones de pago (página VIP)
            </label>
            <textarea
              rows={2}
              value={form.paymentInstructions}
              onChange={(e) =>
                setForm({ ...form, paymentInstructions: e.target.value })
              }
              className="jp-input w-full px-3 py-2 text-xs"
            />
          </div>
        </div>
      ) : null}

      {subTab === "footer" ? (
        <div className="jp-card p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Mensaje de confirmación del formulario de Contacto
            </label>
            <input
              type="text"
              value={form.contactSuccessMessage}
              onChange={(e) =>
                setForm({ ...form, contactSuccessMessage: e.target.value })
              }
              className="jp-input w-full px-3 py-2 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs text-gray-300 mb-1">
              Descripción en el pie de página (Footer)
            </label>
            <textarea
              rows={2}
              value={form.footerDescription}
              onChange={(e) =>
                setForm({ ...form, footerDescription: e.target.value })
              }
              className="jp-input w-full px-3 py-2 text-xs"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs text-gray-300 mb-1">
              Texto de Copyright
            </label>
            <input
              type="text"
              value={form.footerCopyright}
              onChange={(e) =>
                setForm({ ...form, footerCopyright: e.target.value })
              }
              className="jp-input w-full px-3 py-2 text-xs"
            />
          </div>
          {[
            { key: "socialDiscord", label: "URL Discord" },
            { key: "socialTelegram", label: "URL Telegram" },
            { key: "socialYoutube", label: "URL YouTube" },
            { key: "socialTwitter", label: "URL X / Twitter" },
            { key: "socialWhatsapp", label: "URL WhatsApp" },
          ].map((s) => (
            <div key={s.key}>
              <label className="block text-xs text-gray-300 mb-1">
                {s.label}
              </label>
              <input
                type="text"
                value={form[s.key as keyof SiteSettingsData] as string}
                onChange={(e) => setForm({ ...form, [s.key]: e.target.value })}
                placeholder="https://..."
                className="jp-input w-full px-3 py-2 text-xs font-mono-code"
              />
            </div>
          ))}
        </div>
      ) : null}

      {subTab === "avanzado" ? (
        <div className="jp-card p-5 space-y-4">
          <div className="p-4 rounded-xl border border-amber-500/35 bg-amber-500/[0.05] space-y-2">
            <label className="inline-flex items-center gap-2 text-sm font-bold text-amber-300 cursor-pointer">
              <input
                type="checkbox"
                checked={form.maintenanceMode}
                onChange={(e) =>
                  setForm({ ...form, maintenanceMode: e.target.checked })
                }
                className="w-4 h-4 accent-amber-400"
              />
              Activar Modo Mantenimiento (los administradores siguen viendo el sitio)
            </label>
            <input
              type="text"
              value={form.maintenanceMessage}
              onChange={(e) =>
                setForm({ ...form, maintenanceMessage: e.target.value })
              }
              className="jp-input w-full px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              CSS Personalizado (se aplica globalmente a toda la página)
            </label>
            <textarea
              rows={8}
              value={form.customCss}
              onChange={(e) => setForm({ ...form, customCss: e.target.value })}
              placeholder={"/* Ejemplo */\n.jp-card { box-shadow: 0 8px 24px rgba(0,0,0,0.35); }"}
              className="jp-input w-full px-3.5 py-2.5 text-xs font-mono-code"
            />
          </div>
        </div>
      ) : null}
    </form>
  );
}
