import { requireAdmin } from "@/lib/auth";
import { getSiteSettings, updateSiteSettings } from "@/lib/settings";
import { DEFAULT_SITE_SETTINGS, type SiteSettingsData } from "@/lib/constants";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const settings = await getSiteSettings();
  return Response.json({ settings });
}

export async function PUT(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as Partial<SiteSettingsData> & {
      resetDefaults?: boolean;
    };

    if (body.resetDefaults) {
      const reset = await updateSiteSettings({ ...DEFAULT_SITE_SETTINGS });
      return Response.json({ ok: true, settings: reset });
    }

    const patch: Partial<SiteSettingsData> = { ...body };
    if (patch.creditsPerDollar !== undefined) {
      patch.creditsPerDollar = Math.max(1, Math.min(1000, Math.round(Number(patch.creditsPerDollar) || 10)));
    }
    if (patch.monthlyPriceUsd !== undefined) {
      patch.monthlyPriceUsd = Math.max(0.5, Number(patch.monthlyPriceUsd) || 4.99);
    }
    if (patch.yearlyPriceUsd !== undefined) {
      patch.yearlyPriceUsd = Math.max(1, Number(patch.yearlyPriceUsd) || 34.99);
    }
    if (patch.lifetimePriceUsd !== undefined) {
      patch.lifetimePriceUsd = Math.max(1, Number(patch.lifetimePriceUsd) || 79.99);
    }
    if (patch.postsPerPage !== undefined) {
      patch.postsPerPage = Math.max(4, Math.min(48, Math.round(Number(patch.postsPerPage) || 12)));
    }

    const saved = await updateSiteSettings(patch);
    return Response.json({ ok: true, settings: saved });
  } catch (err) {
    console.error("Error guardando ajustes:", err);
    return Response.json(
      { error: "No se pudieron guardar los ajustes." },
      { status: 500 }
    );
  }
}
