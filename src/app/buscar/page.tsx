import Link from "next/link";
import { Search, Sparkles } from "lucide-react";
import { POST_SECTIONS } from "@/lib/constants";
import { getGroupedCheats, getPublicPosts } from "@/lib/queries";
import { PostCard } from "@/components/PostCard";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Buscar Publicaciones",
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; section?: string; category?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const section = (sp.section ?? "all").trim();
  const category = (sp.category ?? "").trim();

  const [posts, matchingCheats] = await Promise.all([
    getPublicPosts({
      query: q || undefined,
      section: section !== "all" ? section : undefined,
      category: category || undefined,
      limit: 60,
    }),
    q ? getGroupedCheats(q) : Promise.resolve([]),
  ]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-[var(--jp-primary)]">
          Buscador Avanzado
        </span>
        <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-white">
          Buscar en el Catálogo
        </h1>
        <p className="text-sm text-[var(--jp-muted)]">
          Encuentra publicaciones por nombre, categoría principal o secundaria, o cualquier palabra en la descripción.
        </p>
      </div>

      <form
        action="/buscar"
        method="GET"
        className="jp-card p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-3"
      >
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-[var(--jp-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            name="q"
            defaultValue={q}
            placeholder="Nombre, categoría o palabra en la descripción..."
            className="jp-input w-full pl-10 pr-3 py-2.5 text-sm"
          />
        </div>
        <div className="md:col-span-3">
          <select
            name="section"
            defaultValue={section}
            className="jp-input w-full px-3 py-2.5 text-sm"
          >
            <option value="all">Todas las secciones</option>
            {POST_SECTIONS.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <input
            type="text"
            name="category"
            defaultValue={category}
            placeholder="Categoría (ej. FPS)"
            className="jp-input w-full px-3 py-2.5 text-sm"
          />
        </div>
        <div className="md:col-span-2">
          <button
            type="submit"
            className="jp-btn-primary w-full py-2.5 px-4 rounded-[0.625rem] text-sm font-bold cursor-pointer"
          >
            Buscar
          </button>
        </div>
      </form>

      {matchingCheats.length > 0 ? (
        <div className="jp-card p-4 border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-amber-400 shrink-0" />
            <p className="text-sm text-gray-200">
              También encontramos{" "}
              <strong className="text-white">{matchingCheats.length}</strong>{" "}
              {matchingCheats.length === 1 ? "juego" : "juegos"} con trucos para{" "}
              <strong className="text-amber-300">&ldquo;{q}&rdquo;</strong>.
            </p>
          </div>
          <Link
            href={`/trucos?q=${encodeURIComponent(q)}`}
            className="px-3.5 py-1.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-semibold hover:bg-amber-500/30 whitespace-nowrap"
          >
            Ver trucos →
          </Link>
        </div>
      ) : null}

      <div className="space-y-4">
        <div className="flex items-center justify-between text-sm text-[var(--jp-muted)]">
          <span>
            <strong className="text-white">{posts.length}</strong>{" "}
            {posts.length === 1 ? "resultado encontrado" : "resultados encontrados"}
            {q ? ` para "${q}"` : ""}
            {category ? ` en categoría "${category}"` : ""}
          </span>
          {q || section !== "all" || category ? (
            <Link href="/buscar" className="text-[var(--jp-primary)] hover:underline text-xs">
              Limpiar filtros
            </Link>
          ) : null}
        </div>

        {posts.length === 0 ? (
          <div className="jp-card p-12 text-center space-y-3">
            <p className="font-display font-bold text-lg text-white">
              Sin coincidencias
            </p>
            <p className="text-sm text-[var(--jp-muted)] max-w-md mx-auto">
              Intenta buscar con menos palabras o revisa nuestra lista de próximos archivos por subir.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <Link
                href="/lista-de-juegos"
                className="px-4 py-2 rounded-lg border border-[var(--jp-border)] text-sm text-white hover:bg-white/5"
              >
                Ver Lista por Subir
              </Link>
              <Link
                href="/contacto"
                className="jp-btn-primary px-4 py-2 rounded-lg text-sm font-semibold"
              >
                Pedir en Contacto
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
