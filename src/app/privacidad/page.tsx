import { Shield } from "lucide-react";
import { getSiteSettings, getStaticPage } from "@/lib/settings";
import { MarkdownLite } from "@/components/MarkdownLite";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Política de Privacidad",
};

export default async function PrivacyPage() {
  const [page, settings] = await Promise.all([
    getStaticPage("privacidad"),
    getSiteSettings(),
  ]);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-2 border-b border-[var(--jp-border)] pb-6">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-400">
          <Shield className="w-4 h-4" />
          <span>{settings.siteName}</span>
        </div>
        <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-white">
          {page?.title || "Política de Privacidad"}
        </h1>
        {page?.subtitle ? (
          <p className="text-sm text-[var(--jp-muted)]">{page.subtitle}</p>
        ) : null}
      </div>

      <article className="jp-card p-6 sm:p-8">
        <MarkdownLite
          content={
            page?.content ||
            "En Juegos Pirata protegemos tu privacidad y solo guardamos los datos necesarios para tu cuenta y soporte."
          }
        />
      </article>
    </div>
  );
}
