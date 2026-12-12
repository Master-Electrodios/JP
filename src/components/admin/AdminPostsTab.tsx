"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Crown,
  Edit3,
  ExternalLink,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  DEFAULT_PREMIUM_HOSTS,
  DEFAULT_VISITOR_HOSTS,
  POST_SECTIONS,
  SECTION_MAP,
  type PostRequirements,
} from "@/lib/constants";
import { sortCategoriesAlphabetically } from "@/lib/utils";

interface LinkDraft {
  tier: "visitor" | "premium";
  hostName: string;
  label: string;
  url: string;
  isActive: boolean;
  custom?: boolean;
}

const OTHER_HOST = "__otro__";

interface AdminPost {
  id: number;
  slug: string;
  title: string;
  section: string;
  platform: string;
  coverUrl: string;
  primaryCategory: string;
  secondaryCategories: string[];
  version: string;
  language: string;
  fileSize: string;
  shortSummary: string;
  description: string;
  requirements: PostRequirements;
  gallery: string[];
  trailerUrl: string | null;
  gameplayUrl: string | null;
  downloadTutorialUrl: string | null;
  downloadInstructions: string | null;
  installTutorialUrl: string | null;
  installInstructions: string | null;
  browserGameUrl: string | null;
  featured: boolean;
  status: "published" | "draft";
  viewsCount: number;
  downloadsCount: number;
  links: LinkDraft[];
}

const emptyForm = () => ({
  id: null as number | null,
  title: "",
  slug: "",
  section: "juegos-windows",
  platform: "Windows 10 / 11 (64-bit)",
  coverUrl: "/images/cover-obsidian.jpg",
  primaryCategory: "ACCIÓN",
  secondaryCsv: "",
  version: "v1.0",
  language: "Español, Inglés",
  fileSize: "1.0 GB",
  shortSummary: "",
  description: "",
  requirements: {
    os: "Windows 10 / 11 (64-bit)",
    processor: "",
    ram: "",
    graphics: "",
    directx: "",
    storage: "",
    notes: "",
  },
  galleryText: "",
  trailerUrl: "",
  gameplayUrl: "",
  downloadTutorialUrl: "",
  downloadInstructions: "",
  installTutorialUrl: "",
  installInstructions: "",
  browserGameUrl: "",
  featured: false,
  status: "published" as "published" | "draft",
  links: [
    {
      tier: "visitor" as const,
      hostName: "Terabox",
      label: "Enlace limitado",
      url: "",
      isActive: true,
    },
    {
      tier: "premium" as const,
      hostName: "Mediafire",
      label: "Descarga directa sin límites",
      url: "",
      isActive: true,
    },
  ] as LinkDraft[],
});

export function AdminPostsTab({
  visitorHosts = [...DEFAULT_VISITOR_HOSTS],
  premiumHosts = [...DEFAULT_PREMIUM_HOSTS],
  onNotify,
}: {
  visitorHosts?: string[];
  premiumHosts?: string[];
  onNotify: (msg: string, type?: "ok" | "err") => void;
}) {
  const [posts, setPosts] = useState<AdminPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [filterSection, setFilterSection] = useState("all");
  const [form, setForm] = useState(emptyForm());

  const loadPosts = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/posts");
      if (res.ok) {
        const data = await res.json();
        setPosts(data.posts ?? []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPosts();
  }, []);

  const startNew = () => {
    setForm(emptyForm());
    setEditing(true);
  };

  const startEdit = (post: AdminPost) => {
    setForm({
      id: post.id,
      title: post.title,
      slug: post.slug,
      section: post.section,
      platform: post.platform,
      coverUrl: post.coverUrl,
      primaryCategory: post.primaryCategory,
      secondaryCsv: (post.secondaryCategories ?? []).join(", "),
      version: post.version,
      language: post.language,
      fileSize: post.fileSize,
      shortSummary: post.shortSummary || "",
      description: post.description,
      requirements: {
        os: post.requirements?.os ?? "",
        processor: post.requirements?.processor ?? "",
        ram: post.requirements?.ram ?? "",
        graphics: post.requirements?.graphics ?? "",
        directx: post.requirements?.directx ?? "",
        storage: post.requirements?.storage ?? "",
        notes: post.requirements?.notes ?? "",
      },
      galleryText: (post.gallery ?? []).join("\n"),
      trailerUrl: post.trailerUrl ?? "",
      gameplayUrl: post.gameplayUrl ?? "",
      downloadTutorialUrl: post.downloadTutorialUrl ?? "",
      downloadInstructions: post.downloadInstructions ?? "",
      installTutorialUrl: post.installTutorialUrl ?? "",
      installInstructions: post.installInstructions ?? "",
      browserGameUrl: post.browserGameUrl ?? "",
      featured: post.featured,
      status: post.status === "draft" ? "draft" : "published",
      links:
        post.links?.length > 0
          ? post.links.map((l) => ({
              tier: l.tier === "premium" ? "premium" : "visitor",
              hostName: l.hostName,
              label: l.label ?? "",
              url: l.url,
              isActive: l.isActive ?? true,
            }))
          : [],
    });
    setEditing(true);
  };

  const handleUploadImage = async (
    file: File,
    target: "cover" | "gallery"
  ) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || "Error subiendo imagen", "err");
        return;
      }
      if (target === "cover") {
        setForm((f) => ({ ...f, coverUrl: data.url }));
      } else {
        setForm((f) => ({
          ...f,
          galleryText: f.galleryText ? `${f.galleryText}\n${data.url}` : data.url,
        }));
      }
      onNotify("Imagen subida correctamente.");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const validLinks = form.links.filter((l) => l.url.trim().length > 0);
    if (validLinks.some((l) => l.hostName.trim().length === 0)) {
      onNotify("Escribe el nombre del servidor en los enlaces marcados como \"Otro\".", "err");
      return;
    }
    setSaving(true);
    try {
      const secondaryCategories = sortCategoriesAlphabetically(
        form.secondaryCsv.split(","),
        form.primaryCategory
      );
      const gallery = form.galleryText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);

      const payload = {
        title: form.title,
        slug: form.slug || undefined,
        section: form.section,
        platform: form.platform,
        coverUrl: form.coverUrl,
        primaryCategory: form.primaryCategory,
        secondaryCategories,
        version: form.version,
        language: form.language,
        fileSize: form.fileSize,
        shortSummary: form.shortSummary,
        description: form.description,
        requirements: form.requirements,
        gallery,
        trailerUrl: form.trailerUrl || null,
        gameplayUrl: form.gameplayUrl || null,
        downloadTutorialUrl: form.downloadTutorialUrl || null,
        downloadInstructions: form.downloadInstructions || null,
        installTutorialUrl: form.installTutorialUrl || null,
        installInstructions: form.installInstructions || null,
        browserGameUrl: form.browserGameUrl || null,
        featured: form.featured,
        status: form.status,
        links: validLinks.map(({ custom: _custom, ...l }) => l),
      };

      const url = form.id ? `/api/admin/posts/${form.id}` : "/api/admin/posts";
      const method = form.id ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || "Error guardando publicación", "err");
        return;
      }
      onNotify(
        form.id
          ? "Publicación actualizada correctamente."
          : "Publicación creada correctamente."
      );
      setEditing(false);
      await loadPosts();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number, title: string) => {
    if (!confirm(`¿Eliminar "${title}" y todos sus enlaces?`)) return;
    const res = await fetch(`/api/admin/posts/${id}`, { method: "DELETE" });
    if (res.ok) {
      onNotify("Publicación eliminada.");
      setPosts((prev) => prev.filter((p) => p.id !== id));
    } else {
      onNotify("No se pudo eliminar.", "err");
    }
  };

  const addLink = (tier: "visitor" | "premium") => {
    const defaultHost =
      tier === "visitor"
        ? visitorHosts[0] || "Terabox"
        : premiumHosts[0] || "Mediafire";
    setForm((f) => ({
      ...f,
      links: [
        ...f.links,
        {
          tier,
          hostName: defaultHost,
          label:
            tier === "visitor"
              ? "Enlace limitado / publicidad"
              : "Descarga directa sin límites",
          url: "",
          isActive: true,
        },
      ],
    }));
  };

  const updateLink = (index: number, patch: Partial<LinkDraft>) => {
    setForm((f) => ({
      ...f,
      links: f.links.map((l, i) => (i === index ? { ...l, ...patch } : l)),
    }));
  };

  const removeLink = (index: number) => {
    setForm((f) => ({
      ...f,
      links: f.links.filter((_, i) => i !== index),
    }));
  };

  const previewSortedSecondary = sortCategoriesAlphabetically(
    form.secondaryCsv.split(","),
    form.primaryCategory
  );

  if (editing) {
    return (
      <form onSubmit={handleSave} className="space-y-6">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--jp-border)] pb-4">
          <h2 className="font-display font-bold text-xl text-white">
            {form.id ? `Editar Publicación #${form.id}` : "Nueva Publicación"}
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--jp-border)] text-xs text-gray-300 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" /> Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="jp-btn-primary inline-flex items-center gap-1.5 px-5 py-2 rounded-lg text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? "Guardando..." : "Guardar Publicación"}</span>
            </button>
          </div>
        </div>

        {/* Basic Info */}
        <div className="jp-card p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Nombre del juego / programa *
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="jp-input w-full px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Slug URL (opcional, auto)
            </label>
            <input
              type="text"
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
              placeholder="mi-juego-pc"
              className="jp-input w-full px-3 py-2 text-sm font-mono-code"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Sección *
            </label>
            <select
              value={form.section}
              onChange={(e) => {
                const sec = SECTION_MAP[e.target.value];
                setForm({
                  ...form,
                  section: e.target.value,
                  platform: sec ? sec.defaultPlatform : form.platform,
                });
              }}
              className="jp-input w-full px-3 py-2 text-sm"
            >
              {POST_SECTIONS.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Plataforma *
            </label>
            <input
              type="text"
              required
              value={form.platform}
              onChange={(e) => setForm({ ...form, platform: e.target.value })}
              className="jp-input w-full px-3 py-2 text-sm"
            />
          </div>
          <div className="flex items-end gap-4">
            <label className="inline-flex items-center gap-2 text-sm text-white cursor-pointer">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                className="w-4 h-4 accent-[var(--jp-primary)]"
              />
              Destacado
            </label>
            <select
              value={form.status}
              onChange={(e) =>
                setForm({
                  ...form,
                  status: e.target.value as "published" | "draft",
                })
              }
              className="jp-input px-3 py-2 text-sm flex-1"
            >
              <option value="published">Publicado</option>
              <option value="draft">Borrador</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Categoría Principal (MAYÚSCULAS) *
            </label>
            <input
              type="text"
              required
              value={form.primaryCategory}
              onChange={(e) =>
                setForm({ ...form, primaryCategory: e.target.value })
              }
              placeholder="Ej. SIMULACIÓN"
              className="jp-input w-full px-3 py-2 text-sm uppercase"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Categorías Secundarias (separadas por coma — se ordenan A-Z automáticamente)
            </label>
            <input
              type="text"
              value={form.secondaryCsv}
              onChange={(e) => setForm({ ...form, secondaryCsv: e.target.value })}
              placeholder="Ej. Terror, 3D, Acción, Monstruos, Aventura, FPS"
              className="jp-input w-full px-3 py-2 text-sm"
            />
            {previewSortedSecondary.length > 0 ? (
              <p className="text-[11px] text-emerald-300 mt-1">
                Vista previa ordenada:{" "}
                <strong>
                  {[
                    form.primaryCategory.trim().toUpperCase(),
                    ...previewSortedSecondary,
                  ].join(", ")}
                </strong>
              </p>
            ) : null}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Versión *
            </label>
            <input
              type="text"
              required
              value={form.version}
              onChange={(e) => setForm({ ...form, version: e.target.value })}
              className="jp-input w-full px-3 py-2 text-sm font-mono-code"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Idioma *
            </label>
            <input
              type="text"
              required
              value={form.language}
              onChange={(e) => setForm({ ...form, language: e.target.value })}
              className="jp-input w-full px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Tamaño *
            </label>
            <input
              type="text"
              required
              value={form.fileSize}
              onChange={(e) => setForm({ ...form, fileSize: e.target.value })}
              className="jp-input w-full px-3 py-2 text-sm font-mono-code"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Imagen de portada (URL o subir archivo) *
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={form.coverUrl}
                onChange={(e) => setForm({ ...form, coverUrl: e.target.value })}
                className="jp-input flex-1 px-3 py-2 text-sm font-mono-code"
              />
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white cursor-pointer whitespace-nowrap">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploading ? "..." : "Subir"}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUploadImage(f, "cover");
                  }}
                />
              </label>
            </div>
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Resumen corto
            </label>
            <input
              type="text"
              value={form.shortSummary}
              onChange={(e) => setForm({ ...form, shortSummary: e.target.value })}
              className="jp-input w-full px-3 py-2 text-sm"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Descripción completa *
            </label>
            <textarea
              rows={5}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="jp-input w-full px-3 py-2 text-sm"
            />
          </div>
        </div>

        {/* Download Links (Visitor + Premium) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Visitor */}
          <div className="jp-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-white">
                Links de Descarga Visitante
              </h3>
              <button
                type="button"
                onClick={() => addLink("visitor")}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs text-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Añadir Link
              </button>
            </div>
            <div className="space-y-2.5">
              {form.links.map((link, idx) =>
                link.tier === "visitor" ? (
                  <div
                    key={idx}
                    className="p-3 rounded-lg bg-black/30 border border-[var(--jp-border)] space-y-2"
                  >
                    <div className="flex gap-2">
                      <select
                        value={link.custom ? OTHER_HOST : link.hostName}
                        onChange={(e) =>
                          e.target.value === OTHER_HOST
                            ? updateLink(idx, { custom: true, hostName: "" })
                            : updateLink(idx, { custom: false, hostName: e.target.value })
                        }
                        className="jp-input px-2.5 py-1.5 text-xs w-40"
                      >
                        {Array.from(new Set([...visitorHosts, link.hostName])).map(
                          (h) => (
                            <option key={h} value={h}>
                              {h}
                            </option>
                          )
                        )}
                        <option value={OTHER_HOST}>Otro (escribir nombre)</option>
                      </select>
                      <input
                        type="text"
                        value={link.label}
                        onChange={(e) => updateLink(idx, { label: e.target.value })}
                        placeholder="Etiqueta (opcional)"
                        className="jp-input flex-1 px-2.5 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => removeLink(idx)}
                        className="p-1.5 text-red-400 hover:bg-red-500/10 rounded cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    {link.custom ? (
                      <input
                        type="text"
                        value={link.hostName}
                        maxLength={80}
                        onChange={(e) => updateLink(idx, { hostName: e.target.value })}
                        placeholder="Nombre personalizado (ej. MiServidor)"
                        className="jp-input w-full px-2.5 py-1.5 text-xs"
                      />
                    ) : null}
                    <input
                      type="url"
                      value={link.url}
                      onChange={(e) => updateLink(idx, { url: e.target.value })}
                      placeholder="https://terabox.com/..."
                      className="jp-input w-full px-2.5 py-1.5 text-xs font-mono-code"
                    />
                  </div>
                ) : null
              )}
            </div>
          </div>

          {/* Premium / VIP */}
          <div className="jp-card p-5 space-y-3 border-amber-500/35">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-amber-300 flex items-center gap-1.5">
                <Crown className="w-4 h-4" /> Links Premium (VIP / Donador)
              </h3>
              <button
                type="button"
                onClick={() => addLink("premium")}
                className="jp-btn-vip inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Añadir VIP
              </button>
            </div>
            <div className="space-y-2.5">
              {form.links.map((link, idx) =>
                link.tier === "premium" ? (
                  <div
                    key={idx}
                    className="p-3 rounded-lg bg-black/30 border border-amber-500/25 space-y-2"
                  >
                    <div className="flex gap-2">
                      <select
                        value={link.custom ? OTHER_HOST : link.hostName}
                        onChange={(e) =>
                          e.target.value === OTHER_HOST
                            ? updateLink(idx, { custom: true, hostName: "" })
                            : updateLink(idx, { custom: false, hostName: e.target.value })
                        }
                        className="jp-input px-2.5 py-1.5 text-xs w-40"
                      >
                        {Array.from(new Set([...premiumHosts, link.hostName])).map(
                          (h) => (
                            <option key={h} value={h}>
                              {h}
                            </option>
                          )
                        )}
                        <option value={OTHER_HOST}>Otro (escribir nombre)</option>
                      </select>
                      <input
                        type="text"
                        value={link.label}
                        onChange={(e) => updateLink(idx, { label: e.target.value })}
                        placeholder="Etiqueta (opcional)"
                        className="jp-input flex-1 px-2.5 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => removeLink(idx)}
                        className="p-1.5 text-red-400 hover:bg-red-500/10 rounded cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    {link.custom ? (
                      <input
                        type="text"
                        value={link.hostName}
                        maxLength={80}
                        onChange={(e) => updateLink(idx, { hostName: e.target.value })}
                        placeholder="Nombre personalizado (ej. MiServidor)"
                        className="jp-input w-full px-2.5 py-1.5 text-xs"
                      />
                    ) : null}
                    <input
                      type="url"
                      value={link.url}
                      onChange={(e) => updateLink(idx, { url: e.target.value })}
                      placeholder="https://mediafire.com/..."
                      className="jp-input w-full px-2.5 py-1.5 text-xs font-mono-code"
                    />
                  </div>
                ) : null
              )}
            </div>
          </div>
        </div>

        {/* Requirements */}
        <div className="jp-card p-5 space-y-3">
          <h3 className="font-display font-bold text-base text-white">
            Requisitos del Sistema
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {[
              { key: "os", label: "Sistema Operativo" },
              { key: "processor", label: "Procesador" },
              { key: "ram", label: "RAM" },
              { key: "graphics", label: "Gráficos" },
              { key: "directx", label: "DirectX / API" },
              { key: "storage", label: "Almacenamiento" },
            ].map((f) => (
              <div key={f.key}>
                <label className="block text-xs text-gray-300 mb-1">
                  {f.label}
                </label>
                <input
                  type="text"
                  value={
                    form.requirements[f.key as keyof typeof form.requirements]
                  }
                  onChange={(e) =>
                    setForm({
                      ...form,
                      requirements: {
                        ...form.requirements,
                        [f.key]: e.target.value,
                      },
                    })
                  }
                  className="jp-input w-full px-3 py-2 text-xs"
                />
              </div>
            ))}
            <div className="md:col-span-3">
              <label className="block text-xs text-gray-300 mb-1">
                Notas adicionales
              </label>
              <input
                type="text"
                value={form.requirements.notes}
                onChange={(e) =>
                  setForm({
                    ...form,
                    requirements: { ...form.requirements, notes: e.target.value },
                  })
                }
                className="jp-input w-full px-3 py-2 text-xs"
              />
            </div>
          </div>
        </div>

        {/* Gallery, Videos & Tutorials */}
        <div className="jp-card p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-gray-300">
                Galería de Imágenes (una URL por línea)
              </label>
              <label className="inline-flex items-center gap-1 text-xs text-[var(--jp-primary)] cursor-pointer hover:underline">
                <Upload className="w-3 h-3" /> Subir imagen a galería
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUploadImage(f, "gallery");
                  }}
                />
              </label>
            </div>
            <textarea
              rows={3}
              value={form.galleryText}
              onChange={(e) => setForm({ ...form, galleryText: e.target.value })}
              className="jp-input w-full px-3 py-2 text-xs font-mono-code"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              URL Video Trailer (YouTube / Vimeo)
            </label>
            <input
              type="text"
              value={form.trailerUrl}
              onChange={(e) => setForm({ ...form, trailerUrl: e.target.value })}
              className="jp-input w-full px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              URL Video Gameplay (YouTube / Vimeo)
            </label>
            <input
              type="text"
              value={form.gameplayUrl}
              onChange={(e) => setForm({ ...form, gameplayUrl: e.target.value })}
              className="jp-input w-full px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              URL Video Tutorial de Descarga
            </label>
            <input
              type="text"
              value={form.downloadTutorialUrl}
              onChange={(e) =>
                setForm({ ...form, downloadTutorialUrl: e.target.value })
              }
              className="jp-input w-full px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              URL Video Tutorial de Instalación
            </label>
            <input
              type="text"
              value={form.installTutorialUrl}
              onChange={(e) =>
                setForm({ ...form, installTutorialUrl: e.target.value })
              }
              className="jp-input w-full px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Instrucciones de Descarga
            </label>
            <textarea
              rows={4}
              value={form.downloadInstructions}
              onChange={(e) =>
                setForm({ ...form, downloadInstructions: e.target.value })
              }
              className="jp-input w-full px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Instrucciones de Instalación
            </label>
            <textarea
              rows={4}
              value={form.installInstructions}
              onChange={(e) =>
                setForm({ ...form, installInstructions: e.target.value })
              }
              className="jp-input w-full px-3 py-2 text-xs"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              URL de Juego para Navegador (opcional; usa &quot;builtin:starblaze&quot; o URL iframe HTML5)
            </label>
            <input
              type="text"
              value={form.browserGameUrl}
              onChange={(e) =>
                setForm({ ...form, browserGameUrl: e.target.value })
              }
              className="jp-input w-full px-3 py-2 text-xs font-mono-code"
            />
          </div>
        </div>
      </form>
    );
  }

  const visiblePosts =
    filterSection === "all"
      ? posts
      : posts.filter((p) => p.section === filterSection);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-2xl text-white">
            Publicaciones ({posts.length})
          </h2>
          <p className="text-xs text-[var(--jp-muted)]">
            Administra juegos, programas, apps, sistemas operativos y sus enlaces Visitante / VIP.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={filterSection}
            onChange={(e) => setFilterSection(e.target.value)}
            className="jp-input px-3 py-2 text-xs"
          >
            <option value="all">Todas las secciones</option>
            {POST_SECTIONS.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={startNew}
            className="jp-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Nueva Publicación
          </button>
        </div>
      </div>

      <div className="jp-card overflow-x-auto">
        {loading ? (
          <p className="p-8 text-center text-sm text-[var(--jp-muted)]">
            Cargando publicaciones...
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="text-[11px] uppercase text-[var(--jp-muted)] border-b border-[var(--jp-border)] bg-black/25">
              <tr>
                <th className="py-2.5 px-4">Título</th>
                <th className="py-2.5 px-3">Sección</th>
                <th className="py-2.5 px-3">Categoría</th>
                <th className="py-2.5 px-3">Versión / Tamaño</th>
                <th className="py-2.5 px-3">Links</th>
                <th className="py-2.5 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--jp-border)]">
              {visiblePosts.map((p) => {
                const vCount = p.links.filter((l) => l.tier === "visitor").length;
                const pCount = p.links.filter((l) => l.tier === "premium").length;
                return (
                  <tr key={p.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={p.coverUrl}
                          alt={p.title}
                          className="w-12 h-8 rounded object-cover border border-[var(--jp-border)] shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-white truncate max-w-[240px]">
                            {p.title}
                          </p>
                          <p className="text-[11px] text-[var(--jp-muted)]">
                            {p.status === "draft" ? "Borrador" : "Publicado"}
                            {p.featured ? " · Destacado" : ""}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-xs text-gray-300">
                      {SECTION_MAP[p.section]?.shortLabel ?? p.section}
                    </td>
                    <td className="py-3 px-3 text-xs">
                      <span className="font-bold text-[var(--jp-primary)]">
                        {p.primaryCategory}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-xs font-mono-code text-gray-300">
                      {p.version} · {p.fileSize}
                    </td>
                    <td className="py-3 px-3 text-xs font-mono-code">
                      <span className="text-gray-300">{vCount} Vis</span> /{" "}
                      <span className="text-amber-300">{pCount} VIP</span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <Link
                          href={`/publicacion/${p.slug}`}
                          target="_blank"
                          className="p-1.5 rounded hover:bg-white/10 text-gray-300"
                          title="Ver publicación"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => startEdit(p)}
                          className="p-1.5 rounded hover:bg-white/10 text-sky-300 cursor-pointer"
                          title="Editar"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(p.id, p.title)}
                          className="p-1.5 rounded hover:bg-red-500/15 text-red-400 cursor-pointer"
                          title="Eliminar"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
