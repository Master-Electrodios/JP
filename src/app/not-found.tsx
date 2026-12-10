import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="max-w-lg mx-auto px-4 py-24 text-center space-y-5">
      <div className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center bg-white/5 border border-[var(--jp-border)] text-[var(--jp-primary)]">
        <Compass className="w-8 h-8" />
      </div>
      <h1 className="font-display font-extrabold text-4xl text-white">404</h1>
      <p className="text-base text-gray-300 font-medium">
        Página no encontrada
      </p>
      <p className="text-sm text-[var(--jp-muted)]">
        La ruta que buscas no existe o fue movida a otra sección del catálogo.
      </p>
      <Link
        href="/"
        className="jp-btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Volver al Inicio</span>
      </Link>
    </div>
  );
}
