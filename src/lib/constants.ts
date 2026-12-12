export type PostSectionSlug =
  | "juegos-windows"
  | "juegos-android"
  | "navegador"
  | "programas-windows"
  | "programas-linux"
  | "aplicaciones-android"
  | "sistemas-operativos";

export interface SectionMeta {
  slug: PostSectionSlug;
  label: string;
  shortLabel: string;
  defaultPlatform: string;
  description: string;
  iconName: string;
}

export const POST_SECTIONS: SectionMeta[] = [
  {
    slug: "juegos-windows",
    label: "Juegos para Windows",
    shortLabel: "Juegos Windows",
    defaultPlatform: "Windows 10 / 11 (64-bit)",
    description:
      "Catálogo completo de títulos para PC con enlaces gratuitos para visitantes y servidores directos de alta velocidad para Donadores y VIP.",
    iconName: "Monitor",
  },
  {
    slug: "juegos-android",
    label: "Juegos para Android",
    shortLabel: "Juegos Android",
    defaultPlatform: "Android 9.0+",
    description:
      "Los mejores juegos portátiles optimizados para dispositivos Android en formato APK + datos listos para instalar.",
    iconName: "Smartphone",
  },
  {
    slug: "navegador",
    label: "Jugar desde el Navegador",
    shortLabel: "Navegador",
    defaultPlatform: "Navegador Web (HTML5)",
    description:
      "Juega al instante sin descargas obligatorias desde Chrome, Firefox, Edge o cualquier navegador moderno.",
    iconName: "Globe",
  },
  {
    slug: "programas-windows",
    label: "Programas para Windows",
    shortLabel: "Programas Windows",
    defaultPlatform: "Windows 10 / 11",
    description:
      "Herramientas de edición, diseño 3D, productividad, utilidades y suites completas para tu equipo Windows.",
    iconName: "AppWindow",
  },
  {
    slug: "programas-linux",
    label: "Programas para Linux",
    shortLabel: "Programas Linux",
    defaultPlatform: "Linux (AppImage / DEB / RPM)",
    description:
      "Software de desarrollo, creatividad y administración de sistemas compatible con las principales distribuciones GNU/Linux.",
    iconName: "Terminal",
  },
  {
    slug: "aplicaciones-android",
    label: "Aplicaciones para Android",
    shortLabel: "Apps Android",
    defaultPlatform: "Android 8.0+",
    description:
      "Utilidades, reproductores multimedia, herramientas de productividad y aplicaciones esenciales para tu smartphone.",
    iconName: "TabletSmartphone",
  },
  {
    slug: "sistemas-operativos",
    label: "Sistemas Operativos",
    shortLabel: "Sistemas Operativos",
    defaultPlatform: "x86_64 / ARM64 (ISO)",
    description:
      "Imágenes ISO verificadas, distribuciones Linux optimizadas para gaming y entornos de escritorio completos.",
    iconName: "Disc",
  },
];

export const SECTION_MAP: Record<string, SectionMeta> = Object.fromEntries(
  POST_SECTIONS.map((s) => [s.slug, s])
);

export const DEFAULT_VISITOR_HOSTS = [
  "Jugar",
  "Terabox",
  "Mega",
  "Upfiles",
  "Katfile",
  "Buzzheavier",
  "Up-4ever",
] as const;

export const DEFAULT_PREMIUM_HOSTS = [
  "Mediafire",
  "Pixeldrain",
  "Gofile",
  "MegaUP",
  "Google Drive",
  "Rapidgator",
  "Blomp",
] as const;

export const REPORT_REASONS = [
  { value: "link_caido", label: "Link caído o eliminado" },
  { value: "archivo_danado", label: "Archivo dañado o incompleto" },
  { value: "contrasena", label: "Problema con contraseña / archivo" },
  { value: "publicidad", label: "Exceso de publicidad o acortador roto" },
  { value: "otro", label: "Otro inconveniente" },
] as const;

export interface PostRequirements {
  os?: string;
  processor?: string;
  ram?: string;
  graphics?: string;
  directx?: string;
  storage?: string;
  notes?: string;
}

export interface NavVisibilityConfig {
  "juegos-windows": boolean;
  "juegos-android": boolean;
  navegador: boolean;
  "programas-windows": boolean;
  "programas-linux": boolean;
  "aplicaciones-android": boolean;
  "sistemas-operativos": boolean;
  trucos: boolean;
  lista: boolean;
  tienda: boolean;
  vip: boolean;
  enlaces: boolean;
  contacto: boolean;
}

export interface SiteSettingsData {
  siteName: string;
  slogan: string;
  metaDescription: string;
  logoUrl: string;
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  heroImageUrl: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  showHero: boolean;
  showAnnouncement: boolean;
  announcementText: string;
  announcementLink: string;
  // Colors & Theme
  primaryColor: string;
  primaryHoverColor: string;
  vipColor: string;
  bgColor: string;
  surfaceColor: string;
  surfaceHoverColor: string;
  borderColor: string;
  textColor: string;
  mutedTextColor: string;
  fontFamily: "space-grotesk" | "inter" | "system";
  cardRadius: "md" | "lg" | "xl" | "2xl";
  // Home layout options
  featuredSectionTitle: string;
  latestSectionTitle: string;
  postsPerPage: number;
  showQuickFeatures: boolean;
  // Navigation labels & toggles
  navLabels: Record<string, string>;
  navVisibility: NavVisibilityConfig;
  // Footer & Social
  footerDescription: string;
  footerCopyright: string;
  socialDiscord: string;
  socialTelegram: string;
  socialYoutube: string;
  socialTwitter: string;
  socialWhatsapp: string;
  // Monetization & Downloads
  creditsPerDollar: number;
  currencySymbol: string;
  monthlyPriceUsd: number;
  yearlyPriceUsd: number;
  lifetimePriceUsd: number;
  monthlyFeatures: string[];
  yearlyFeatures: string[];
  lifetimeFeatures: string[];
  paymentInstructions: string;
  visitorHosts: string[];
  premiumHosts: string[];
  // Messages & Labels
  contactSuccessMessage: string;
  visitorLinksLabel: string;
  visitorLinksNote: string;
  premiumLinksLabel: string;
  premiumLinksNote: string;
  // Advanced
  maintenanceMode: boolean;
  maintenanceMessage: string;
  customCss: string;
}

export const DEFAULT_SITE_SETTINGS: SiteSettingsData = {
  siteName: "Juegos Pirata",
  slogan: "Si solo compras una licencia, piratear no es robar.",
  metaDescription:
    "Portal de juegos para Windows y Android, juegos de navegador, programas para Windows y Linux, aplicaciones Android, sistemas operativos y trucos de juegos.",
  logoUrl: "",
  heroBadge: "Catálogo Actualizado · Acceso Directo VIP",
  heroTitle: "Juegos Pirata",
  heroSubtitle:
    "Descarga juegos, programas, aplicaciones y sistemas operativos con enlaces para visitantes o velocidad directa ilimitada para Donadores y VIP.",
  heroImageUrl: "/images/hero-vault.jpg",
  heroPrimaryCta: "Explorar Catálogo",
  heroSecondaryCta: "Planes VIP y Donaciones",
  showHero: true,
  showAnnouncement: true,
  announcementText:
    "Por cada $1 USD de donación recibes 10 descargas directas sin publicidad · Planes VIP Mensual, Anual y De por Vida disponibles.",
  announcementLink: "/vip",
  primaryColor: "#E63946",
  primaryHoverColor: "#FF4D5A",
  vipColor: "#F59E0B",
  bgColor: "#0A0B0E",
  surfaceColor: "#13151B",
  surfaceHoverColor: "#1B1E27",
  borderColor: "#262A36",
  textColor: "#F3F4F6",
  mutedTextColor: "#9CA3AF",
  fontFamily: "space-grotesk",
  cardRadius: "xl",
  featuredSectionTitle: "Destacados de la Semana",
  latestSectionTitle: "Últimas Publicaciones",
  postsPerPage: 12,
  showQuickFeatures: true,
  navLabels: {
    "juegos-windows": "Juegos Windows",
    "juegos-android": "Juegos Android",
    navegador: "Navegador",
    "programas-windows": "Programas Windows",
    "programas-linux": "Programas Linux",
    "aplicaciones-android": "Apps Android",
    "sistemas-operativos": "Sistemas Operativos",
    trucos: "Trucos de Juegos",
    lista: "Lista de Juegos",
    tienda: "Tienda",
    vip: "VIP / Donar",
    enlaces: "Enlaces",
    contacto: "Contacto",
  },
  navVisibility: {
    "juegos-windows": true,
    "juegos-android": true,
    navegador: true,
    "programas-windows": true,
    "programas-linux": true,
    "aplicaciones-android": true,
    "sistemas-operativos": true,
    trucos: true,
    lista: true,
    tienda: true,
    vip: true,
    enlaces: true,
    contacto: true,
  },
  footerDescription:
    "Tu comunidad hispana para descubrir juegos de Windows, Android, títulos para navegador, programas de PC y Linux, sistemas operativos, trucos y recursos digitales.",
  footerCopyright: "© 2026 Juegos Pirata. Todos los derechos reservados.",
  socialDiscord: "https://discord.com",
  socialTelegram: "https://telegram.org",
  socialYoutube: "https://youtube.com",
  socialTwitter: "https://x.com",
  socialWhatsapp: "",
  creditsPerDollar: 10,
  currencySymbol: "$",
  monthlyPriceUsd: 4.99,
  yearlyPriceUsd: 34.99,
  lifetimePriceUsd: 79.99,
  monthlyFeatures: [
    "Descargas directas ILIMITADAS por 30 días",
    "Acceso total a Mediafire, Pixeldrain, Gofile, MegaUP, Google Drive, Rapidgator y Blomp",
    "Sin acortadores, sin límites ni esperas",
    "Historial completo de actividades en tu cuenta",
  ],
  yearlyFeatures: [
    "Descargas directas ILIMITADAS por 365 días",
    "Ahorra más de un 40% respecto al plan mensual",
    "Prioridad en soporte y pedidos de la Lista de Juegos",
    "Insignia VIP Dorada y acceso a todos los espejos premium",
  ],
  lifetimeFeatures: [
    "Pago único: descargas directas ILIMITADAS para siempre",
    "Acceso permanente a todos los servidores premium actuales y futuros",
    "Prioridad máxima en reparación de links reportados",
    "Insignia VIP Vitalicia exclusiva en tu perfil",
  ],
  paymentInstructions:
    "Solicita el aporte o el plan y guarda la referencia que aparece en Mi Cuenta. Contacta con el equipo para conocer el medio de pago. El acceso se activa únicamente tras verificar el ingreso; no se realizan cobros automáticos.",
  visitorHosts: [...DEFAULT_VISITOR_HOSTS],
  premiumHosts: [...DEFAULT_PREMIUM_HOSTS],
  contactSuccessMessage:
    "Gracias por tu comentario, en breve te daremos una respuesta.",
  visitorLinksLabel: "Enlaces para Visitantes",
  visitorLinksNote:
    "Descarga gratuita mediante servidores con límite de velocidad o publicidad (Terabox, Mega, Upfiles, Katfile, Buzzheavier, Up-4ever).",
  premiumLinksLabel: "Enlaces Directos VIP / Donador",
  premiumLinksNote:
    "Servidores directos y sin limitaciones (Mediafire, Pixeldrain, Gofile, MegaUP, Google Drive, Rapidgator, Blomp). Donadores: 1 crédito por juego ($1 = 10 juegos). VIP: Ilimitado.",
  maintenanceMode: false,
  maintenanceMessage:
    "Estamos realizando tareas de mantenimiento y mejorando el catálogo. Vuelve en unos minutos.",
  customCss: "",
};
