import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";
import { SECTION_MAP } from "@/lib/constants";
import { getPublicPosts } from "@/lib/queries";
import { PostCard } from "@/components/PostCard";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const meta = SECTION_MAP[slug];
  if (!meta) return { title: "Sección no encontrada" };
  return {
    title: meta.label,
    description: meta.description,
  };
}

export default async function SectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const section = SECTION_MAP[slug];
  if (!section) notFound();

  const posts = await getPublicPosts({
    section: section.slug,
    query: sp.q,
    category: sp.category,
    limit: 60,
  });

  // Collect distinct categories sorted alphabetically for quick filter chips
  const allPostsInSection =
    sp.q || sp.category
      ? await getPublicPosts({ section: section.slug, limit: 60 })
      : posts;

  const catSet = new Set<string>();
  for (const p of allPostsInSection) {
    catSet.add(p.primaryCategory);
    for (const sc of p.secondaryCategories) catSet.add(sc);
  }
  const categories = Array.from(catSet).sort((a, b) =>
    a.localeCompare(b, "es", { sensitivity: "base" })
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-4 border-b border-[var(--jp-border)] pb-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--jp-muted)] hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Volver al inicio</span>
        </Link>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--jp-primary)]">
              {section.defaultPlatform}
            </span>
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-white">
              {section.label}
            </h1>
            <p className="text-sm text-[var(--jp-muted)] leading-relaxed">
              {section.description}
            </p>
          </div>

          <form
            action={`/seccion/${section.slug}`}
            method="GET"
            className="flex items-center gap-2 w-full lg:w-80"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[var(--jp-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                name="q"
                defaultValue={sp.q ?? ""}
                placeholder={`Filtrar en ${section.shortLabel}...`}
                className="jp-input w-full pl-9 pr-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="jp-btn-primary px-4 py-2 rounded-[0.625rem] text-sm font-semibold cursor-pointer"
            >
              Filtrar
            </button>
          </form>
        </div>

        {categories.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <Link
              href={`/seccion/${section.slug}`}
              className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                !sp.category
                  ? "bg-[var(--jp-primary)] border-[var(--jp-primary)] text-white"
                  : "border-[var(--jp-border)] bg-[var(--jp-surface)] text-[var(--jp-muted)] hover:text-white"
              }`}
            >
              Todas las categorías
            </Link>
            {categories.map((cat) => {
              const active =
                sp.category?.toLowerCase() === cat.toLowerCase();
              return (
                <Link
                  key={cat}
                  href={`/seccion/${section.slug}?category=${encodeURIComponent(cat)}`}
                  className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                    active
                      ? "bg-[var(--jp-primary)] border-[var(--jp-primary)] text-white"
                      : "border-[var(--jp-border)] bg-[var(--jp-surface)] text-[var(--jp-muted)] hover:text-white"
                  }`}
                >
                  {cat}
                </Link>
              );
            })}
          </div>
        ) : null}
      </div>

      {posts.length === 0 ? (
        <div className="jp-card p-12 text-center space-y-3">
          <p className="text-lg font-display font-bold text-white">
            No se encontraron resultados en {section.label}
          </p>
          <p className="text-sm text-[var(--jp-muted)]">
            Prueba con otra palabra clave o solicita este título desde la página de contacto.
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <Link
              href={`/seccion/${section.slug}`}
              className="px-4 py-2 rounded-lg border border-[var(--jp-border)] text-sm text-white hover:bg-white/5"
            >
              Ver todo
            </Link>
            <Link
              href="/contacto"
              className="jp-btn-primary px-4 py-2 rounded-lg text-sm font-semibold"
            >
              Solicitar archivo
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-xs text-[var(--jp-muted)]">
            Mostrando <strong className="text-white">{posts.length}</strong>{" "}
            {posts.length === 1 ? "publicación" : "publicaciones"}
            {sp.category ? (
              <>
                {" "}
                en la categoría <strong className="text-[var(--jp-primary)]">{sp.category}</strong>
              </>
            ) : null}
            {sp.q ? (
              <>
                {" "}
                para <strong className="text-white">&ldquo;{sp.q}&rdquo;</strong>
              </>
            ) : null}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
