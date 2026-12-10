"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ExternalLink } from "lucide-react";
import type { SiteSettingsData } from "@/lib/constants";

export function Footer({ settings }: { settings: SiteSettingsData }) {
  const pathname = usePathname();
  if (pathname.startsWith("/panel-secreto")) return null;

  const socials = [
    { label: "Discord", url: settings.socialDiscord },
    { label: "Telegram", url: settings.socialTelegram },
    { label: "YouTube", url: settings.socialYoutube },
    { label: "X / Twitter", url: settings.socialTwitter },
    { label: "WhatsApp", url: settings.socialWhatsapp },
  ].filter((s) => s.url && s.url.trim().length > 0);

  return (
    <footer
      className="border-t mt-16"
      style={{
        backgroundColor: "var(--jp-surface)",
        borderColor: "var(--jp-border)",
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div className="space-y-3">
          <h3 className="font-display font-bold text-xl text-white">
            {settings.siteName}
          </h3>
          <p className="text-sm font-medium text-[var(--jp-primary)] italic">
            &ldquo;{settings.slogan}&rdquo;
          </p>
          <p className="text-xs leading-relaxed text-[var(--jp-muted)]">
            {settings.footerDescription}
          </p>
        </div>

        <div className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-white">
            Secciones del Catálogo
          </h4>
          <ul className="space-y-2 text-sm text-[var(--jp-muted)]">
            <li>
              <Link href="/seccion/juegos-windows" className="hover:text-white transition-colors">
                Juegos para Windows
              </Link>
            </li>
            <li>
              <Link href="/seccion/juegos-android" className="hover:text-white transition-colors">
                Juegos para Android
              </Link>
            </li>
            <li>
              <Link href="/seccion/navegador" className="hover:text-white transition-colors">
                Jugar desde el Navegador
              </Link>
            </li>
            <li>
              <Link href="/seccion/programas-windows" className="hover:text-white transition-colors">
                Programas para Windows
              </Link>
            </li>
            <li>
              <Link href="/seccion/programas-linux" className="hover:text-white transition-colors">
                Programas para Linux
              </Link>
            </li>
            <li>
              <Link href="/seccion/aplicaciones-android" className="hover:text-white transition-colors">
                Aplicaciones para Android
              </Link>
            </li>
            <li>
              <Link href="/seccion/sistemas-operativos" className="hover:text-white transition-colors">
                Sistemas Operativos
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-white">
            Comunidad y Recursos
          </h4>
          <ul className="space-y-2 text-sm text-[var(--jp-muted)]">
            <li>
              <Link href="/trucos" className="hover:text-white transition-colors">
                Trucos de Juegos
              </Link>
            </li>
            <li>
              <Link href="/lista-de-juegos" className="hover:text-white transition-colors">
                Lista de Juegos por Subir
              </Link>
            </li>
            <li>
              <Link href="/vip" className="hover:text-amber-300 text-amber-400 font-medium transition-colors">
                Donación y Suscripción VIP
              </Link>
            </li>
            <li>
              <Link href="/tienda" className="hover:text-white transition-colors">
                Tienda Virtual
              </Link>
            </li>
            <li>
              <Link href="/enlaces" className="hover:text-white transition-colors">
                Enlaces a Otras Páginas
              </Link>
            </li>
            <li>
              <Link href="/buscar" className="hover:text-white transition-colors">
                Buscador Avanzado
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-white">
            Información y Soporte
          </h4>
          <ul className="space-y-2 text-sm text-[var(--jp-muted)]">
            <li>
              <Link href="/sobre-nosotros" className="hover:text-white transition-colors">
                Sobre Nosotros
              </Link>
            </li>
            <li>
              <Link href="/privacidad" className="hover:text-white transition-colors">
                Política de Privacidad
              </Link>
            </li>
            <li>
              <Link href="/contacto" className="hover:text-white transition-colors">
                Contacto
              </Link>
            </li>
            <li>
              <Link href="/cuenta" className="hover:text-white transition-colors">
                Mi Cuenta / Actividad
              </Link>
            </li>
          </ul>

          {socials.length > 0 ? (
            <div className="pt-3 flex flex-wrap gap-2">
              {socials.map((s) => (
                <a
                  key={s.label}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs border border-[var(--jp-border)] text-[var(--jp-muted)] hover:text-white hover:border-white/30 transition-colors"
                >
                  <span>{s.label}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      <div
        className="border-t py-4 px-4 sm:px-6"
        style={{ borderColor: "var(--jp-border)" }}
      >
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[var(--jp-muted)]">
          <span>{settings.footerCopyright}</span>
          <span>&ldquo;{settings.slogan}&rdquo;</span>
        </div>
      </div>
    </footer>
  );
}
