"use client";

import { useEffect, useState } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import { formatCents, formatDateEs } from "@/lib/utils";

interface StoreItemRow {
  id: number;
  title: string;
  category: string;
  coverUrl: string;
  version: string;
  fileSize: string;
  description: string;
  features: string[];
  priceCents: number;
  downloadUrl: string;
  isActive: boolean;
  salesCount: number;
}

interface OrderRow {
  id: number;
  username: string;
  email: string;
  itemTitle: string;
  amountCents: number;
  createdAt: string;
}

export function AdminStoreTab({
  onNotify,
}: {
  onNotify: (msg: string, type?: "ok" | "err") => void;
}) {
  const [items, setItems] = useState<StoreItemRow[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Recursos Digitales");
  const [priceUsd, setPriceUsd] = useState("4.99");
  const [version, setVersion] = useState("v1.0");
  const [fileSize, setFileSize] = useState("500 MB");
  const [coverUrl, setCoverUrl] = useState("/images/cover-store-pack.jpg");
  const [downloadUrl, setDownloadUrl] = useState("");
  const [description, setDescription] = useState("");
  const [featuresText, setFeaturesText] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const res = await fetch("/api/admin/store");
    if (res.ok) {
      const data = await res.json();
      setItems(data.items ?? []);
      setOrders(data.orders ?? []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/store", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          category,
          priceUsd: Number(priceUsd),
          version,
          fileSize,
          coverUrl,
          downloadUrl,
          description,
          features: featuresText
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean),
          isActive: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || "Error al crear producto", "err");
        return;
      }
      onNotify("Producto agregado a la tienda.");
      setTitle("");
      setDownloadUrl("");
      setDescription("");
      setFeaturesText("");
      await load();
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("¿Eliminar este producto de la tienda?")) return;
    await fetch(`/api/admin/store?id=${id}`, { method: "DELETE" });
    setItems((prev) => prev.filter((i) => i.id !== id));
    onNotify("Producto eliminado.");
  };

  return (
    <div className="space-y-6">
      <h2 className="font-display font-bold text-2xl text-white">
        Tienda Virtual ({items.length} archivos)
      </h2>

      <form onSubmit={handleAdd} className="jp-card p-5 space-y-3">
        <h3 className="font-display font-bold text-sm text-white">
          Añadir archivo de pago
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Título del archivo *"
            className="jp-input px-3 py-2 text-xs md:col-span-2"
          />
          <input
            type="number"
            step="0.01"
            min="0.5"
            required
            value={priceUsd}
            onChange={(e) => setPriceUsd(e.target.value)}
            placeholder="Precio USD *"
            className="jp-input px-3 py-2 text-xs font-mono-code"
          />
          <input
            type="text"
            required
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Categoría"
            className="jp-input px-3 py-2 text-xs"
          />
          <input
            type="text"
            value={version}
            onChange={(e) => setVersion(e.target.value)}
            placeholder="Versión"
            className="jp-input px-3 py-2 text-xs"
          />
          <input
            type="text"
            value={fileSize}
            onChange={(e) => setFileSize(e.target.value)}
            placeholder="Tamaño"
            className="jp-input px-3 py-2 text-xs"
          />
          <input
            type="text"
            required
            value={coverUrl}
            onChange={(e) => setCoverUrl(e.target.value)}
            placeholder="URL imagen de portada *"
            className="jp-input px-3 py-2 text-xs font-mono-code"
          />
          <input
            type="url"
            required
            value={downloadUrl}
            onChange={(e) => setDownloadUrl(e.target.value)}
            placeholder="URL descarga directa privada (https://...) *"
            className="jp-input px-3 py-2 text-xs font-mono-code md:col-span-2"
          />
          <textarea
            rows={2}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Descripción del archivo *"
            className="jp-input px-3 py-2 text-xs md:col-span-3"
          />
          <textarea
            rows={2}
            value={featuresText}
            onChange={(e) => setFeaturesText(e.target.value)}
            placeholder="Características incluidas (una por línea)"
            className="jp-input px-3 py-2 text-xs md:col-span-3"
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="jp-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Publicar en Tienda
        </button>
      </form>

      <div className="jp-card overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-black/25 text-[var(--jp-muted)] uppercase border-b border-[var(--jp-border)]">
            <tr>
              <th className="py-2.5 px-4">Producto</th>
              <th className="py-2.5 px-3">Categoría</th>
              <th className="py-2.5 px-3">Precio</th>
              <th className="py-2.5 px-3">Ventas</th>
              <th className="py-2.5 px-4 text-right">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--jp-border)]">
            {items.map((item) => (
              <tr key={item.id}>
                <td className="py-2.5 px-4 font-semibold text-white">
                  {item.title}
                </td>
                <td className="py-2.5 px-3 text-gray-300">{item.category}</td>
                <td className="py-2.5 px-3 font-mono-code text-amber-300">
                  {formatCents(item.priceCents)}
                </td>
                <td className="py-2.5 px-3 font-mono-code text-gray-300">
                  {item.salesCount}
                </td>
                <td className="py-2.5 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="p-1.5 text-red-400 hover:bg-red-500/15 rounded cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {orders.length > 0 ? (
        <div className="jp-card p-5 space-y-3">
          <h3 className="font-display font-bold text-sm text-white">
            Últimas compras ({orders.length})
          </h3>
          <div className="divide-y divide-[var(--jp-border)] text-xs">
            {orders.map((o) => (
              <div
                key={o.id}
                className="py-2 flex flex-wrap items-center justify-between gap-2"
              >
                <span className="text-white">
                  <strong>{o.username}</strong> compró{" "}
                  <span className="text-amber-300">{o.itemTitle}</span>
                </span>
                <span className="text-[var(--jp-muted)] font-mono-code">
                  {formatCents(o.amountCents)} · {formatDateEs(o.createdAt)}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

interface ExtLinkRow {
  id: number;
  title: string;
  url: string;
  description: string;
  category: string;
  badge: string | null;
  sortOrder: number;
}

export function AdminExternalLinksTab({
  onNotify,
}: {
  onNotify: (msg: string, type?: "ok" | "err") => void;
}) {
  const [links, setLinks] = useState<ExtLinkRow[]>([]);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [category, setCategory] = useState("Recomendada");
  const [badge, setBadge] = useState("");
  const [description, setDescription] = useState("");

  const load = async () => {
    const res = await fetch("/api/admin/links");
    if (res.ok) {
      const data = await res.json();
      setLinks(data.links ?? []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/links", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        url,
        category,
        badge: badge || null,
        description,
        sortOrder: links.length + 1,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      onNotify(data.error || "Error", "err");
      return;
    }
    onNotify("Enlace agregado.");
    setTitle("");
    setUrl("");
    setBadge("");
    setDescription("");
    await load();
  };

  const remove = async (id: number) => {
    await fetch(`/api/admin/links?id=${id}`, { method: "DELETE" });
    setLinks((prev) => prev.filter((l) => l.id !== id));
    onNotify("Enlace eliminado.");
  };

  return (
    <div className="space-y-6">
      <h2 className="font-display font-bold text-2xl text-white">
        Enlaces a Otras Páginas ({links.length})
      </h2>

      <form onSubmit={handleAdd} className="jp-card p-5 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Nombre de la página *"
            className="jp-input px-3 py-2 text-xs"
          />
          <input
            type="url"
            required
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://..."
            className="jp-input px-3 py-2 text-xs font-mono-code"
          />
          <input
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Categoría (ej. Herramientas, Mis Páginas)"
            className="jp-input px-3 py-2 text-xs"
          />
          <input
            type="text"
            value={badge}
            onChange={(e) => setBadge(e.target.value)}
            placeholder="Etiqueta opcional (ej. Recomendada)"
            className="jp-input px-3 py-2 text-xs"
          />
          <textarea
            rows={2}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Descripción breve de la página *"
            className="jp-input px-3 py-2 text-xs md:col-span-2"
          />
        </div>
        <button
          type="submit"
          className="jp-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Añadir Enlace
        </button>
      </form>

      <div className="space-y-2">
        {links.map((l) => (
          <div
            key={l.id}
            className="jp-card p-4 flex items-start justify-between gap-4 text-xs"
          >
            <div className="space-y-1">
              <p className="font-bold text-white text-sm">{l.title}</p>
              <p className="font-mono-code text-sky-300">{l.url}</p>
              <p className="text-[var(--jp-muted)]">{l.description}</p>
            </div>
            <button
              type="button"
              onClick={() => remove(l.id)}
              className="p-1.5 text-red-400 hover:bg-red-500/15 rounded cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

interface PageDraft {
  slug: "sobre-nosotros" | "privacidad";
  title: string;
  subtitle: string;
  content: string;
}

export function AdminStaticPagesTab({
  onNotify,
}: {
  onNotify: (msg: string, type?: "ok" | "err") => void;
}) {
  const [pages, setPages] = useState<Record<string, PageDraft>>({
    "sobre-nosotros": {
      slug: "sobre-nosotros",
      title: "Sobre Nosotros",
      subtitle: "",
      content: "",
    },
    privacidad: {
      slug: "privacidad",
      title: "Política de Privacidad",
      subtitle: "",
      content: "",
    },
  });
  const [active, setActive] = useState<"sobre-nosotros" | "privacidad">(
    "sobre-nosotros"
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/admin/pages")
      .then((r) => (r.ok ? r.json() : { pages: [] }))
      .then((d) => {
        const next: Record<string, PageDraft> = {
          "sobre-nosotros": {
            slug: "sobre-nosotros",
            title: "Sobre Nosotros",
            subtitle: "",
            content: "",
          },
          privacidad: {
            slug: "privacidad",
            title: "Política de Privacidad",
            subtitle: "",
            content: "",
          },
        };
        for (const p of d.pages ?? []) {
          if (p.slug === "sobre-nosotros" || p.slug === "privacidad") {
            next[p.slug] = {
              slug: p.slug,
              title: p.title,
              subtitle: p.subtitle || "",
              content: p.content,
            };
          }
        }
        setPages(next);
      });
  }, []);

  const current = pages[active];

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/pages", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(current),
      });
      if (res.ok) {
        onNotify(`Página "${current.title}" guardada correctamente.`);
      } else {
        onNotify("Error guardando página.", "err");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <h2 className="font-display font-bold text-2xl text-white">
        Páginas Estáticas (Sobre Nosotros & Privacidad)
      </h2>

      <div className="flex gap-2">
        {[
          { slug: "sobre-nosotros" as const, label: "Sobre Nosotros" },
          { slug: "privacidad" as const, label: "Política de Privacidad" },
        ].map((t) => (
          <button
            key={t.slug}
            type="button"
            onClick={() => setActive(t.slug)}
            className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
              active === t.slug
                ? "bg-[var(--jp-primary)] text-white"
                : "bg-white/5 text-gray-300 border border-[var(--jp-border)]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSave} className="jp-card p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Título de la página
            </label>
            <input
              type="text"
              required
              value={current.title}
              onChange={(e) =>
                setPages({
                  ...pages,
                  [active]: { ...current, title: e.target.value },
                })
              }
              className="jp-input w-full px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Subtítulo
            </label>
            <input
              type="text"
              value={current.subtitle}
              onChange={(e) =>
                setPages({
                  ...pages,
                  [active]: { ...current, subtitle: e.target.value },
                })
              }
              className="jp-input w-full px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-300 mb-1">
            Contenido (admite encabezados ##, ###, **negritas** y listas)
          </label>
          <textarea
            rows={14}
            required
            value={current.content}
            onChange={(e) =>
              setPages({
                ...pages,
                [active]: { ...current, content: e.target.value },
              })
            }
            className="jp-input w-full px-3.5 py-2.5 text-xs font-mono-code leading-relaxed"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="jp-btn-primary inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-xs font-bold cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? "Guardando..." : "Guardar Página"}</span>
        </button>
      </form>
    </div>
  );
}
