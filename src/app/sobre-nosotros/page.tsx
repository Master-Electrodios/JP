import { Info } from "lucide-react";
import { getSiteSettings, getStaticPage } from "@/lib/settings";
import { MarkdownLite } from "@/components/MarkdownLite";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Sobre Nosotros",
};

export default async function AboutPage() {
  const [page, settings] = await Promise.all([
    getStaticPage("sobre-nosotros"),
    getSiteSettings(),
  ]);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-2 border-b border-[var(--jp-border)] pb-6">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--jp-primary)]">
          <Info className="w-4 h-4" />
          <span>{settings.siteName}</span>
        </div>
        <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-white">
          {page?.title || "Sobre Nosotros"}
        </h1>
        <p className="text-sm sm:text-base text-amber-300 italic">
          &ldquo;{page?.subtitle || settings.slogan}&rdquo;
        </p>
      </div>

      <article className="jp-card p-6 sm:p-8">
        <MarkdownLite
          content={
            page?.content ||
            `Bienvenido a **${settings.siteName}**. ${settings.footerDescription}`
          }
        />
      </article>
    </div>
  );
}
