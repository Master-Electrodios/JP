import type { MetadataRoute } from "next";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { posts } from "@/db/schema";
import { POST_SECTIONS } from "@/lib/constants";
import { siteOrigin } from "@/lib/site-origin";

export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteOrigin();
  const paths = ["/", "/trucos", "/tienda", "/vip", "/contacto", "/sobre-nosotros", "/privacidad", "/lista-de-juegos", "/enlaces", ...POST_SECTIONS.map(s => `/seccion/${s.slug}`)];
  const published = await db.select({ slug: posts.slug, updated: posts.updatedAt }).from(posts).where(eq(posts.status, "published")).limit(49_000);
  return [...paths.map(p => ({ url: base + p })), ...published.map(p => ({ url: `${base}/publicacion/${encodeURIComponent(p.slug)}`, lastModified: p.updated }))];
}
