import Link from "next/link";
import { Download, HardDrive, Play, Star } from "lucide-react";
import type { PublicPostCard } from "@/lib/queries";
import { SECTION_MAP } from "@/lib/constants";

export function PostCard({ post }: { post: PublicPostCard }) {
  const sectionLabel = SECTION_MAP[post.section]?.shortLabel ?? post.platform;
  const isBrowserGame = post.section === "navegador";

  return (
    <Link
      href={`/publicacion/${post.slug}`}
      className="jp-card jp-card-hover group flex flex-col overflow-hidden"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-[#0b0d12]">
        <img
          src={post.coverUrl}
          alt={post.title}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/20" />

        {/* Top badges */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
          <span
            className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider text-white shadow"
            style={{ backgroundColor: "var(--jp-primary)" }}
          >
            {post.primaryCategory}
          </span>
          {post.avgRating > 0 ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black/70 backdrop-blur-sm text-[11px] font-semibold text-amber-300 border border-white/10">
              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
              {post.avgRating.toFixed(1)}
            </span>
          ) : null}
        </div>

        {/* Bottom platform tag */}
        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
          <span className="px-2 py-0.5 rounded bg-black/70 backdrop-blur-sm text-[11px] text-gray-200 border border-white/10 truncate">
            {sectionLabel}
          </span>
          {isBrowserGame ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/90 text-[10px] font-bold text-black">
              <Play className="w-2.5 h-2.5 fill-current" />
              JUGAR
            </span>
          ) : (
            <span className="font-mono-code text-[10.5px] px-1.5 py-0.5 rounded bg-black/70 text-gray-200 border border-white/10">
              {post.version}
            </span>
          )}
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col gap-2.5">
        <h3 className="font-display font-bold text-base text-white leading-snug line-clamp-2 group-hover:text-[var(--jp-primary-hover)] transition-colors">
          {post.title}
        </h3>

        {post.secondaryCategories.length > 0 ? (
          <p className="text-[11.5px] text-[var(--jp-muted)] truncate">
            {post.secondaryCategories.join(", ")}
          </p>
        ) : null}

        <div className="mt-auto pt-2.5 border-t border-[var(--jp-border)] flex items-center justify-between text-xs text-[var(--jp-muted)]">
          <span className="inline-flex items-center gap-1 font-mono-code text-gray-300">
            <HardDrive className="w-3.5 h-3.5 text-[var(--jp-muted)]" />
            {post.fileSize}
          </span>
          <span className="inline-flex items-center gap-1 font-mono-code">
            <Download className="w-3.5 h-3.5 text-[var(--jp-primary)]" />
            {post.downloadsCount.toLocaleString("es-ES")}
          </span>
        </div>
      </div>
    </Link>
  );
}
