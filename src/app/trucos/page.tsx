import { Sparkles } from "lucide-react";
import { getGroupedCheats } from "@/lib/queries";
import { CheatsClient } from "@/components/CheatsClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Trucos de Juegos",
  description:
    "Colección de trucos y códigos agrupados por juego. Copia cualquier código con un clic o descarga la lista completa de uno o varios juegos.",
};

export default async function CheatsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const sp = await searchParams;
  const groups = await getGroupedCheats();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-2 border-b border-[var(--jp-border)] pb-6">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--jp-primary)]">
          <Sparkles className="w-4 h-4" />
          <span>Base de Datos de Códigos</span>
        </div>
        <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-white">
          Trucos de Juegos
        </h1>
        <p className="text-sm text-[var(--jp-muted)] max-w-2xl">
          Todos los trucos están agrupados por juego con su código, para qué sirve y descripción detallada. Haz clic en cualquier código para copiarlo o selecciona uno o varios juegos para descargar su lista en TXT o Excel/CSV.
        </p>
      </div>

      <CheatsClient initialGroups={groups} initialQuery={sp.q ?? ""} />
    </div>
  );
}
