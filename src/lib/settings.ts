import { eq } from "drizzle-orm";
import { db } from "@/db";
import { siteSettings, staticPages } from "@/db/schema";
import { DEFAULT_SITE_SETTINGS, type SiteSettingsData } from "@/lib/constants";

export async function getSiteSettings(): Promise<SiteSettingsData> {
  try {
    const rows = await db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.id, 1))
      .limit(1);

    if (rows.length === 0 || !rows[0].data) {
      return { ...DEFAULT_SITE_SETTINGS };
    }

    const stored = rows[0].data;
    return {
      ...DEFAULT_SITE_SETTINGS,
      ...stored,
      paymentInstructions: stored.paymentInstructions?.includes("activación inmediata de demostración") ? DEFAULT_SITE_SETTINGS.paymentInstructions : (stored.paymentInstructions || DEFAULT_SITE_SETTINGS.paymentInstructions),
      navLabels: {
        ...DEFAULT_SITE_SETTINGS.navLabels,
        ...(stored.navLabels ?? {}),
      },
      navVisibility: {
        ...DEFAULT_SITE_SETTINGS.navVisibility,
        ...(stored.navVisibility ?? {}),
      },
      visitorHosts:
        Array.isArray(stored.visitorHosts) && stored.visitorHosts.length > 0
          ? stored.visitorHosts
          : DEFAULT_SITE_SETTINGS.visitorHosts,
      premiumHosts:
        Array.isArray(stored.premiumHosts) && stored.premiumHosts.length > 0
          ? stored.premiumHosts
          : DEFAULT_SITE_SETTINGS.premiumHosts,
    };
  } catch {
    return { ...DEFAULT_SITE_SETTINGS };
  }
}

export async function updateSiteSettings(
  patch: Partial<SiteSettingsData>
): Promise<SiteSettingsData> {
  const current = await getSiteSettings();
  const merged: SiteSettingsData = {
    ...current,
    ...patch,
    navLabels: {
      ...current.navLabels,
      ...(patch.navLabels ?? {}),
    },
    navVisibility: {
      ...current.navVisibility,
      ...(patch.navVisibility ?? {}),
    },
  };

  await db
    .insert(siteSettings)
    .values({ id: 1, data: merged, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: siteSettings.id,
      set: { data: merged, updatedAt: new Date() },
    });

  return merged;
}

export async function getStaticPage(slug: string) {
  const rows = await db
    .select()
    .from(staticPages)
    .where(eq(staticPages.slug, slug))
    .limit(1);
  return rows[0] ?? null;
}
