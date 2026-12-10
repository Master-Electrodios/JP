import Link from "next/link";
import { ListChecks, MessageSquarePlus } from "lucide-react";
import { getGroupedUpcomingItems } from "@/lib/queries";
import { UpcomingClient } from "@/components/UpcomingClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Lista de Juegos por Subir",
  description:
    "Consulta los próximos juegos, programas, aplicaciones y sistemas operativos agrupados por plataforma y tipo de archivo.",
};

export default async function UpcomingListPage() {
  const groups = await getGroupedUpcomingItems();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--jp-border)] pb-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-400">
            <ListChecks className="w-4 h-4" />
            <span>Próximas Subidas</span>
          </div>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-white">
            Lista de Juegos y Programas por Subir
          </h1>
          <p className="text-sm text-[var(--jp-muted)]">
            Cada lista se agrupa por tipo de archivo y plataforma (Juegos para PC, Programas para Windows, Android, Linux, Sistemas Operativos). Vota por los que quieres ver primero.
          </p>
        </div>

        <Link
          href="/contacto"
          className="jp-btn-primary inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold whitespace-nowrap self-start sm:self-auto"
        >
          <MessageSquarePlus className="w-4 h-4" />
          <span>Sugerir un archivo</span>
        </Link>
      </div>

      <UpcomingClient initialGroups={groups} />
    </div>
  );
}
