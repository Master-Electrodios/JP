import { ExternalLink, Globe } from "lucide-react";
import { getPublicExternalLinks } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Enlaces a Otras Páginas",
  description: "Páginas recomendadas, proyectos propios y herramientas esenciales para la comunidad.",
};

export default async function ExternalLinksPage() {
  const links = await getPublicExternalLinks();

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-2 border-b border-[var(--jp-border)] pb-6">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-400">
          <Globe className="w-4 h-4" />
          <span>Directorio Recomendado</span>
        </div>
        <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-white">
          Enlaces a Otras Páginas
        </h1>
        <p className="text-sm text-[var(--jp-muted)] max-w-2xl">
          Otras páginas nuestras, proyectos amigos y herramientas útiles que recomendamos para aprovechar al máximo tus juegos, programas y sistemas operativos.
        </p>
      </div>

      {links.length === 0 ? (
        <div className="jp-card p-10 text-center text-sm text-[var(--jp-muted)]">
          Aún no hay enlaces publicados en esta sección.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {links.map((link) => (
            <a
              key={link.id}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="jp-card jp-card-hover p-5 flex flex-col justify-between space-y-4 group"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--jp-primary)]">
                    {link.category}
                  </span>
                  {link.badge ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/10 text-gray-200 border border-[var(--jp-border)]">
                      {link.badge}
                    </span>
                  ) : null}
                </div>

                <h2 className="font-display font-bold text-lg text-white group-hover:text-[var(--jp-primary-hover)] transition-colors flex items-center gap-2">
                  <span>{link.title}</span>
                  <ExternalLink className="w-4 h-4 shrink-0 opacity-60 group-hover:opacity-100" />
                </h2>

                <p className="text-xs sm:text-sm text-[var(--jp-muted)] leading-relaxed">
                  {link.description}
                </p>
              </div>

              <div className="pt-3 border-t border-[var(--jp-border)] text-xs font-mono-code text-sky-400 truncate">
                {link.url.replace(/^https?:\/\//, "")}
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
