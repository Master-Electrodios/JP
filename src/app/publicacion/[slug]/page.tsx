import { notFound } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Download,
  Eye,
  HardDrive,
  Languages,
  Layers,
  Monitor,
  Star,
  Tag,
} from "lucide-react";
import { getPublicPostBySlug, getPublicPosts } from "@/lib/queries";
import { getCurrentUser } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";
import { SECTION_MAP } from "@/lib/constants";
import { isSafeUrl } from "@/lib/utils";
import { PostDetailClient } from "@/components/PostDetailClient";
import { StarblazeGame } from "@/components/StarblazeGame";
import { PostCard } from "@/components/PostCard";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getPublicPostBySlug(slug);
  if (!post) return { title: "Publicación no encontrada" };
  return {
    title: `${post.title} (${post.version})`,
    description: post.shortSummary || post.description.slice(0, 160),
    alternates: { canonical: `/publicacion/${encodeURIComponent(post.slug)}` },
  };
}

export default async function PostDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [post, user, settings] = await Promise.all([
    getPublicPostBySlug(slug),
    getCurrentUser(),
    getSiteSettings(),
  ]);

  if (!post) notFound();

  const related = (
    await getPublicPosts({ section: post.section, limit: 5 })
  )
    .filter((p) => p.id !== post.id)
    .slice(0, 4);

  const sectionMeta = SECTION_MAP[post.section];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-10">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--jp-muted)]">
        <Link href="/" className="inline-flex items-center gap-1 hover:text-white">
          <ArrowLeft className="w-3.5 h-3.5" /> Inicio
        </Link>
        <span>/</span>
        {sectionMeta ? (
          <>
            <Link
              href={`/seccion/${sectionMeta.slug}`}
              className="hover:text-white"
            >
              {sectionMeta.label}
            </Link>
            <span>/</span>
          </>
        ) : null}
        <span className="text-white truncate max-w-xs">{post.title}</span>
      </div>

      {/* Top Publication Hero Card */}
      <section className="jp-card overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-0">
          <div className="lg:col-span-5 relative bg-black min-h-[260px] lg:min-h-[360px]">
            <img
              src={post.coverUrl}
              alt={post.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-[var(--jp-surface)]" />
          </div>

          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              {/* Primary Category + Alphabetical Secondary Categories */}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/buscar?category=${encodeURIComponent(post.primaryCategory)}`}
                    className="px-3 py-1 rounded-md text-xs font-extrabold uppercase tracking-wider text-white shadow"
                    style={{ backgroundColor: "var(--jp-primary)" }}
                  >
                    {post.primaryCategory}
                  </Link>
                  {post.secondaryCategories.map((cat) => (
                    <Link
                      key={cat}
                      href={`/buscar?category=${encodeURIComponent(cat)}`}
                      className="px-2.5 py-1 rounded-md text-xs font-medium bg-white/5 border border-[var(--jp-border)] text-gray-200 hover:border-[var(--jp-primary)] transition-colors"
                    >
                      {cat}
                    </Link>
                  ))}
                </div>
                <p className="text-[11px] text-[var(--jp-muted)]">
                  Categorías:{" "}
                  <span className="text-gray-300 font-medium">
                    {[post.primaryCategory, ...post.secondaryCategories].join(", ")}
                  </span>
                </p>
              </div>

              <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-white leading-tight">
                {post.title}
              </h1>

              {post.shortSummary ? (
                <p className="text-sm sm:text-base text-gray-300 leading-relaxed">
                  {post.shortSummary}
                </p>
              ) : null}

              {/* Metadata Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="p-3 rounded-xl bg-black/35 border border-[var(--jp-border)]">
                  <div className="flex items-center gap-1.5 text-[11px] text-[var(--jp-muted)] mb-1">
                    <Monitor className="w-3.5 h-3.5 text-[var(--jp-primary)]" />
                    <span>Plataforma</span>
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-white">
                    {post.platform}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-black/35 border border-[var(--jp-border)]">
                  <div className="flex items-center gap-1.5 text-[11px] text-[var(--jp-muted)] mb-1">
                    <Tag className="w-3.5 h-3.5 text-amber-400" />
                    <span>Versión</span>
                  </div>
                  <p className="text-xs sm:text-sm font-mono-code font-semibold text-white">
                    {post.version}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-black/35 border border-[var(--jp-border)]">
                  <div className="flex items-center gap-1.5 text-[11px] text-[var(--jp-muted)] mb-1">
                    <Languages className="w-3.5 h-3.5 text-sky-400" />
                    <span>Idioma</span>
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-white">
                    {post.language}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-black/35 border border-[var(--jp-border)]">
                  <div className="flex items-center gap-1.5 text-[11px] text-[var(--jp-muted)] mb-1">
                    <HardDrive className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Tamaño</span>
                  </div>
                  <p className="text-xs sm:text-sm font-mono-code font-semibold text-white">
                    {post.fileSize}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[var(--jp-border)]">
              <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--jp-muted)] font-mono-code">
                <span className="inline-flex items-center gap-1.5">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  <strong className="text-white">
                    {post.avgRating > 0 ? post.avgRating.toFixed(1) : "—"}
                  </strong>{" "}
                  ({post.reviews.length} opiniones)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Download className="w-4 h-4 text-[var(--jp-primary)]" />
                  {post.downloadsCount.toLocaleString("es-ES")} descargas
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Eye className="w-4 h-4" />
                  {post.viewsCount.toLocaleString("es-ES")} vistas
                </span>
              </div>

              <a
                href="#descargas"
                className="jp-btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold shadow"
              >
                <Download className="w-4 h-4" />
                <span>Ir a los Enlaces</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Playable Browser Game Embed (if section is 'navegador' or browserGameUrl is set) */}
      {post.browserGameUrl === "builtin:starblaze" ? (
        <StarblazeGame />
      ) : post.browserGameUrl && isSafeUrl(post.browserGameUrl) ? (
        <div className="jp-card overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--jp-border)] text-sm font-display font-bold text-white">
            Jugar directamente en el Navegador
          </div>
          <iframe
            src={post.browserGameUrl}
            title={post.title}
            className="w-full h-[480px] bg-black"
            sandbox="allow-scripts allow-same-origin allow-pointer-lock"
            allowFullScreen
          />
        </div>
      ) : null}

      {/* Interactive Download Links, Tabs, Reviews & Report Modal */}
      <PostDetailClient
        post={post}
        initialUser={user}
        visitorLinksLabel={settings.visitorLinksLabel}
        visitorLinksNote={settings.visitorLinksNote}
        premiumLinksLabel={settings.premiumLinksLabel}
        premiumLinksNote={settings.premiumLinksNote}
        creditsPerDollar={settings.creditsPerDollar}
      />

      {/* Related Posts */}
      {related.length > 0 ? (
        <section className="space-y-4 pt-4 border-t border-[var(--jp-border)]">
          <h2 className="font-display font-bold text-xl text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-[var(--jp-primary)]" />
            <span>Más en {sectionMeta?.label ?? "esta sección"}</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {related.map((item) => (
              <PostCard key={item.id} post={item} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
