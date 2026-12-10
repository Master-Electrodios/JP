"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Download, ExternalLink, HardDrive, ShoppingCart, Tag } from "lucide-react";
import { formatCents } from "@/lib/utils";

interface StoreProduct {
  id: number;
  slug: string;
  title: string;
  category: string;
  coverUrl: string;
  version: string;
  fileSize: string;
  description: string;
  features: string[];
  priceCents: number;
  salesCount: number;
}

export function StoreClient({
  items,
  initialOwnedIds,
  isAuthenticated,
  currencySymbol,
}: {
  items: StoreProduct[];
  initialOwnedIds: number[];
  isAuthenticated: boolean;
  currencySymbol: string;
}) {
  const router = useRouter();
  const [ownedIds, setOwnedIds] = useState<number[]>(initialOwnedIds);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [downloadUrls, setDownloadUrls] = useState<Record<number, string>>({});
  const [notice, setNotice] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const categories = Array.from(new Set(items.map((i) => i.category))).sort((a, b) =>
    a.localeCompare(b, "es")
  );

  const visible =
    categoryFilter === "all"
      ? items
      : items.filter((i) => i.category === categoryFilter);

  const handlePurchase = async (itemId: number) => {
    if (!isAuthenticated) {
      router.push("/cuenta?next=/tienda");
      return;
    }
    setBusyId(itemId);
    setNotice(null);
    try {
      const res = await fetch("/api/store/purchase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ type: "err", text: data.error || "No se pudo completar la compra." });
        return;
      }
      if (data.alreadyOwned) setOwnedIds((prev) => (prev.includes(itemId) ? prev : [...prev, itemId]));
      if (data.downloadUrl) {
        setDownloadUrls((prev) => ({ ...prev, [itemId]: data.downloadUrl }));
      }
      setNotice({ type: "ok", text: data.message });
    } catch {
      setNotice({ type: "err", text: "Error de conexión." });
    } finally {
      setBusyId(null);
    }
  };

  const handleDownload = async (itemId: number) => {
    setBusyId(itemId);
    try {
      const res = await fetch(`/api/store/download/${itemId}`, { method: "POST" });
      const data = await res.json();
      if (res.ok && data.url) {
        setDownloadUrls((prev) => ({ ...prev, [itemId]: data.url }));
      } else {
        setNotice({ type: "err", text: data.error || "No autorizado." });
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {notice ? (
        <div
          className={`p-4 rounded-xl border text-sm font-medium ${
            notice.type === "ok"
              ? "bg-emerald-500/10 border-emerald-500/35 text-emerald-200"
              : "bg-red-500/10 border-red-500/35 text-red-200"
          }`}
        >
          {notice.text} {notice.type === "ok" && <a href="/cuenta" className="underline font-bold">Ver Mi Cuenta →</a>}
        </div>
      ) : null}

      {categories.length > 1 ? (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCategoryFilter("all")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              categoryFilter === "all"
                ? "bg-[var(--jp-primary)] border-[var(--jp-primary)] text-white"
                : "border-[var(--jp-border)] bg-[var(--jp-surface)] text-[var(--jp-muted)] hover:text-white"
            }`}
          >
            Todos ({items.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                categoryFilter === cat
                  ? "bg-[var(--jp-primary)] border-[var(--jp-primary)] text-white"
                  : "border-[var(--jp-border)] bg-[var(--jp-surface)] text-[var(--jp-muted)] hover:text-white"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      ) : null}

      {visible.length === 0 ? (
        <div className="jp-card p-12 text-center text-sm text-[var(--jp-muted)]">
          No hay archivos disponibles en la tienda por el momento.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {visible.map((item) => {
            const owned = ownedIds.includes(item.id);
            const url = downloadUrls[item.id];
            return (
              <article
                key={item.id}
                className="jp-card overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[16/9] bg-black overflow-hidden">
                  <img
                    src={item.coverUrl}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20" />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md text-[11px] font-bold bg-black/75 border border-white/15 text-amber-300">
                    {item.category}
                  </span>
                  {owned ? (
                    <span className="absolute top-3 right-3 px-2.5 py-1 rounded-md text-[11px] font-bold bg-emerald-500 text-black">
                      Adquirido
                    </span>
                  ) : null}
                  <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
                    <h2 className="font-display font-bold text-xl text-white">
                      {item.title}
                    </h2>
                    <span className="font-display font-extrabold text-xl text-amber-300 whitespace-nowrap bg-black/75 px-3 py-1 rounded-lg border border-amber-500/30">
                      {formatCents(item.priceCents, currencySymbol)}
                    </span>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-3 text-xs font-mono-code text-[var(--jp-muted)]">
                      <span className="inline-flex items-center gap-1">
                        <Tag className="w-3.5 h-3.5 text-amber-400" /> {item.version}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <HardDrive className="w-3.5 h-3.5 text-emerald-400" /> {item.fileSize}
                      </span>
                      <span>{item.salesCount} descargas</span>
                    </div>

                    <p className="text-sm text-gray-300 leading-relaxed">
                      {item.description}
                    </p>

                    {item.features.length > 0 ? (
                      <ul className="space-y-1.5 text-xs text-gray-300 pt-1">
                        {item.features.map((f, i) => (
                          <li key={i} className="flex items-center gap-2">
                            <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>

                  <div className="pt-3 border-t border-[var(--jp-border)] space-y-2">
                    {url ? (
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-sm font-extrabold transition-colors"
                      >
                        <ExternalLink className="w-4 h-4" />
                        <span>Abrir Descarga Directa</span>
                      </a>
                    ) : owned ? (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => handleDownload(item.id)}
                        className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-200 hover:bg-emerald-500/30 text-sm font-bold cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                        <span>
                          {busyId === item.id
                            ? "Obteniendo enlace..."
                            : "Descargar Archivo Adquirido"}
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => handlePurchase(item.id)}
                        className="jp-btn-vip w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-extrabold cursor-pointer disabled:opacity-50"
                      >
                        <ShoppingCart className="w-4 h-4" />
                        <span>
                          {busyId === item.id
                            ? "Procesando..."
                            : isAuthenticated
                            ? `Solicitar compra · ${formatCents(item.priceCents, currencySymbol)}`
                            : "Iniciar sesión para comprar"}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
