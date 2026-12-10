"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Layers } from "lucide-react";
import type { PublicPostCard } from "@/lib/queries";
import { POST_SECTIONS } from "@/lib/constants";
import { PostCard } from "./PostCard";

export function HomeCatalog({
  initialPosts,
  sectionTitle,
  counts,
}: {
  initialPosts: PublicPostCard[];
  sectionTitle: string;
  counts: Record<string, number>;
}) {
  const [activeSection, setActiveSection] = useState<string>("all");

  const filtered =
    activeSection === "all"
      ? initialPosts
      : initialPosts.filter((p) => p.section === activeSection);

  const tabs = [
    { slug: "all", label: "Todo", count: initialPosts.length },
    ...POST_SECTIONS.map((s) => ({
      slug: s.slug,
      label: s.shortLabel,
      count: counts[s.slug] ?? 0,
    })),
  ];

  return (
    <section id="catalogo" className="space-y-6 scroll-mt-28">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--jp-primary)] mb-1">
            <Layers className="w-3.5 h-3.5" />
            <span>Catálogo General</span>
          </div>
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
            {sectionTitle}
          </h2>
        </div>

        {activeSection !== "all" ? (
          <Link
            href={`/seccion/${activeSection}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--jp-primary)] hover:underline"
          >
            <span>Ver toda la sección</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        ) : (
          <Link
            href="/buscar"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--jp-muted)] hover:text-white transition-colors"
          >
            <span>Explorar con filtros</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        )}
      </div>

      {/* Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {tabs.map((tab) => {
          const active = activeSection === tab.slug;
          return (
            <button
              key={tab.slug}
              type="button"
              onClick={() => setActiveSection(tab.slug)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap border transition-colors cursor-pointer ${
                active
                  ? "bg-[var(--jp-primary)] border-[var(--jp-primary)] text-white"
                  : "bg-[var(--jp-surface)] border-[var(--jp-border)] text-[var(--jp-muted)] hover:text-white hover:border-white/25"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`font-mono-code text-[11px] px-1.5 py-0.5 rounded ${
                  active ? "bg-black/25 text-white" : "bg-white/5 text-gray-400"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="jp-card p-10 text-center space-y-2">
          <p className="text-white font-medium">
            Aún no hay publicaciones en esta sección.
          </p>
          <p className="text-sm text-[var(--jp-muted)]">
            Consulta nuestra{" "}
            <Link href="/lista-de-juegos" className="text-[var(--jp-primary)] underline">
              Lista de Juegos por Subir
            </Link>{" "}
            para ver las próximas novedades.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filtered.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </section>
  );
}
