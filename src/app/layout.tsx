import type { Metadata } from "next";
import type { ReactNode } from "react";
import localFont from "next/font/local";
import { siteOrigin } from "@/lib/site-origin";
import "./globals.css";
import { getSiteSettings } from "@/lib/settings";
import { getCurrentUser } from "@/lib/auth";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

const inter = localFont({
  src: "../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  weight: "100 900", variable: "--font-inter", display: "swap",
});
const spaceGrotesk = localFont({
  src: "../../node_modules/@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2",
  weight: "300 700", variable: "--font-space-grotesk", display: "swap",
});
const jetbrainsMono = localFont({
  src: "../../node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2",
  weight: "100 800", variable: "--font-jetbrains-mono", display: "swap",
});

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  return {
    title: {
      default: `${settings.siteName} — ${settings.slogan}`,
      template: `%s | ${settings.siteName}`,
    },
    metadataBase: new URL(siteOrigin()),
    description: settings.metaDescription,
    openGraph: { type: "website", locale: "es_ES", siteName: settings.siteName, images: [settings.heroImageUrl || "/images/hero-vault.jpg"] },
  };
}

const RADIUS_MAP: Record<string, string> = {
  md: "0.375rem",
  lg: "0.5rem",
  xl: "0.75rem",
  "2xl": "1rem",
};

function sanitizeHexColor(val: string, fallback: string): string {
  return /^#[0-9a-fA-F]{3,8}$/.test(val.trim()) ? val.trim() : fallback;
}

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [settings, user] = await Promise.all([
    getSiteSettings(),
    getCurrentUser(),
  ]);

  const cssVars = {
    "--jp-primary": sanitizeHexColor(settings.primaryColor, "#E63946"),
    "--jp-primary-hover": sanitizeHexColor(settings.primaryHoverColor, "#FF4D5A"),
    "--jp-vip": sanitizeHexColor(settings.vipColor, "#F59E0B"),
    "--jp-bg": sanitizeHexColor(settings.bgColor, "#0A0B0E"),
    "--jp-surface": sanitizeHexColor(settings.surfaceColor, "#13151B"),
    "--jp-surface-hover": sanitizeHexColor(settings.surfaceHoverColor, "#1B1E27"),
    "--jp-border": sanitizeHexColor(settings.borderColor, "#262A36"),
    "--jp-text": sanitizeHexColor(settings.textColor, "#F3F4F6"),
    "--jp-muted": sanitizeHexColor(settings.mutedTextColor, "#9CA3AF"),
    "--jp-radius": RADIUS_MAP[settings.cardRadius] ?? "0.75rem",
    "--font-display":
      settings.fontFamily === "inter"
        ? "var(--font-inter)"
        : settings.fontFamily === "system"
        ? "system-ui"
        : "var(--font-space-grotesk)",
  } as React.CSSProperties;

  return (
    <html
      lang="es"
      className={`${inter.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable}`}
      style={cssVars}
    >
      <body className="min-h-screen flex flex-col font-sans antialiased selection:bg-[var(--jp-primary)] selection:text-white">
        {settings.customCss ? (
          <style
            dangerouslySetInnerHTML={{
              __html: settings.customCss.replace(/<\/style/gi, ""),
            }}
          />
        ) : null}
        <Navbar settings={settings} user={user} />
        <main className="flex-1">{children}</main>
        <Footer settings={settings} />
      </body>
    </html>
  );
}
