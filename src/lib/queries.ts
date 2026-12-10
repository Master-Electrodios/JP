import { and, asc, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import {
  cheats,
  downloadLinks,
  externalLinks,
  posts,
  reviews,
  storeItems,
  upcomingItems,
} from "@/db/schema";
import { sortCategoriesAlphabetically } from "@/lib/utils";

export interface PublicPostCard {
  id: number;
  slug: string;
  title: string;
  section: string;
  platform: string;
  coverUrl: string;
  primaryCategory: string;
  secondaryCategories: string[];
  version: string;
  language: string;
  fileSize: string;
  shortSummary: string;
  featured: boolean;
  viewsCount: number;
  downloadsCount: number;
  avgRating: number;
  reviewsCount: number;
  createdAt: string;
}

export async function getPublicPosts(options?: {
  section?: string;
  query?: string;
  category?: string;
  featuredOnly?: boolean;
  limit?: number;
  offset?: number;
}): Promise<PublicPostCard[]> {
  const conditions: SQL[] = [eq(posts.status, "published")];

  if (options?.section && options.section !== "all") {
    conditions.push(eq(posts.section, options.section));
  }

  if (options?.featuredOnly) {
    conditions.push(eq(posts.featured, true));
  }

  if (options?.category && options.category.trim()) {
    const catTerm = `%${options.category.trim()}%`;
    conditions.push(
      or(
        ilike(posts.primaryCategory, catTerm),
        sql`CAST(${posts.secondaryCategories} AS TEXT) ILIKE ${catTerm}`
      )!
    );
  }

  if (options?.query && options.query.trim()) {
    const q = `%${options.query.trim()}%`;
    conditions.push(
      or(
        ilike(posts.title, q),
        ilike(posts.primaryCategory, q),
        sql`CAST(${posts.secondaryCategories} AS TEXT) ILIKE ${q}`,
        ilike(posts.description, q),
        ilike(posts.shortSummary, q),
        ilike(posts.platform, q)
      )!
    );
  }

  const limit = Math.min(Math.max(options?.limit ?? 48, 1), 120);
  const offset = Math.max(options?.offset ?? 0, 0);

  const rows = await db
    .select({
      post: posts,
      avgRating: sql<number>`COALESCE((SELECT ROUND(AVG(r.rating)::numeric, 1)::float FROM reviews r WHERE r.post_id = ${posts.id}), 0)`,
      reviewsCount: sql<number>`COALESCE((SELECT COUNT(*)::int FROM reviews r WHERE r.post_id = ${posts.id}), 0)`,
    })
    .from(posts)
    .where(and(...conditions))
    .orderBy(desc(posts.createdAt), desc(posts.id))
    .limit(limit)
    .offset(offset);

  return rows.map(({ post, avgRating, reviewsCount }) => ({
    id: post.id,
    slug: post.slug,
    title: post.title,
    section: post.section,
    platform: post.platform,
    coverUrl: post.coverUrl,
    primaryCategory: post.primaryCategory.toLocaleUpperCase("es-ES"),
    secondaryCategories: sortCategoriesAlphabetically(
      post.secondaryCategories ?? [],
      post.primaryCategory
    ),
    version: post.version,
    language: post.language,
    fileSize: post.fileSize,
    shortSummary: post.shortSummary,
    featured: post.featured,
    viewsCount: post.viewsCount,
    downloadsCount: post.downloadsCount,
    avgRating: Number(avgRating) || 0,
    reviewsCount: Number(reviewsCount) || 0,
    createdAt: post.createdAt.toISOString(),
  }));
}

/**
 * Fetches full post detail for visitors/users.
 * IMPORTANT: Never returns raw URLs for `premium` tier links (only metadata + id).
 */
export async function getPublicPostBySlug(slug: string) {
  const found = await db
    .select()
    .from(posts)
    .where(and(eq(posts.slug, slug), eq(posts.status, "published")))
    .limit(1);

  if (found.length === 0) return null;
  const post = found[0];

  const [links, postReviews] = await Promise.all([
    db
      .select()
      .from(downloadLinks)
      .where(and(eq(downloadLinks.postId, post.id), eq(downloadLinks.isActive, true)))
      .orderBy(asc(downloadLinks.sortOrder), asc(downloadLinks.id)),
    db
      .select()
      .from(reviews)
      .where(eq(reviews.postId, post.id))
      .orderBy(desc(reviews.createdAt)),
  ]);

  const visitorLinks = links
    .filter((l) => l.tier === "visitor")
    .map((l) => ({
      id: l.id,
      tier: "visitor" as const,
      hostName: l.hostName,
      label: l.label,
      url: l.url,
      clicksCount: l.clicksCount,
    }));

  // Redact premium URL completely on server-side! Only unlocked via POST /api/downloads/[linkId]
  const premiumLinks = links
    .filter((l) => l.tier === "premium")
    .map((l) => ({
      id: l.id,
      tier: "premium" as const,
      hostName: l.hostName,
      label: l.label,
      clicksCount: l.clicksCount,
    }));

  const avgRating =
    postReviews.length > 0
      ? Number(
          (
            postReviews.reduce((acc, r) => acc + r.rating, 0) / postReviews.length
          ).toFixed(1)
        )
      : 0;

  return {
    id: post.id,
    slug: post.slug,
    title: post.title,
    section: post.section,
    platform: post.platform,
    coverUrl: post.coverUrl,
    primaryCategory: post.primaryCategory.toLocaleUpperCase("es-ES"),
    secondaryCategories: sortCategoriesAlphabetically(
      post.secondaryCategories ?? [],
      post.primaryCategory
    ),
    version: post.version,
    language: post.language,
    fileSize: post.fileSize,
    shortSummary: post.shortSummary,
    description: post.description,
    requirements: post.requirements ?? {},
    gallery: post.gallery ?? [],
    trailerUrl: post.trailerUrl,
    gameplayUrl: post.gameplayUrl,
    downloadTutorialUrl: post.downloadTutorialUrl,
    downloadInstructions: post.downloadInstructions,
    installTutorialUrl: post.installTutorialUrl,
    installInstructions: post.installInstructions,
    browserGameUrl: post.browserGameUrl,
    featured: post.featured,
    viewsCount: post.viewsCount,
    downloadsCount: post.downloadsCount,
    createdAt: post.createdAt.toISOString(),
    updatedAt: post.updatedAt.toISOString(),
    visitorLinks,
    premiumLinks,
    avgRating,
    reviews: postReviews.map((r) => ({
      id: r.id,
      authorName: r.authorName,
      rating: r.rating,
      comment: r.comment,
      createdAt: r.createdAt.toISOString(),
    })),
  };
}

export async function getGroupedCheats(search?: string) {
  const all = await db
    .select()
    .from(cheats)
    .orderBy(asc(cheats.gameName), asc(cheats.id));

  const q = search?.trim().toLowerCase() ?? "";
  const filtered = q
    ? all.filter(
        (c) =>
          c.gameName.toLowerCase().includes(q) ||
          c.code.toLowerCase().includes(q) ||
          c.purpose.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q)
      )
    : all;

  const map = new Map<
    string,
    Array<{
      id: number;
      gameName: string;
      code: string;
      purpose: string;
      description: string;
    }>
  >();

  for (const row of filtered) {
    const existing = map.get(row.gameName) ?? [];
    existing.push({
      id: row.id,
      gameName: row.gameName,
      code: row.code,
      purpose: row.purpose,
      description: row.description,
    });
    map.set(row.gameName, existing);
  }

  return Array.from(map.entries())
    .sort((a, b) => a[0].localeCompare(b[0], "es", { sensitivity: "base" }))
    .map(([gameName, items]) => ({ gameName, items }));
}

export async function getGroupedUpcomingItems(search?: string) {
  const all = await db
    .select()
    .from(upcomingItems)
    .orderBy(asc(upcomingItems.groupName), desc(upcomingItems.votesCount), asc(upcomingItems.fileName));

  const q = search?.trim().toLowerCase() ?? "";
  const filtered = q
    ? all.filter(
        (item) =>
          item.fileName.toLowerCase().includes(q) ||
          item.groupName.toLowerCase().includes(q) ||
          item.platform.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q)
      )
    : all;

  const map = new Map<
    string,
    Array<{
      id: number;
      groupName: string;
      fileName: string;
      platform: string;
      description: string;
      status: string;
      votesCount: number;
    }>
  >();

  for (const row of filtered) {
    const arr = map.get(row.groupName) ?? [];
    arr.push({
      id: row.id,
      groupName: row.groupName,
      fileName: row.fileName,
      platform: row.platform,
      description: row.description,
      status: row.status,
      votesCount: row.votesCount,
    });
    map.set(row.groupName, arr);
  }

  return Array.from(map.entries())
    .sort((a, b) => a[0].localeCompare(b[0], "es", { sensitivity: "base" }))
    .map(([groupName, items]) => ({ groupName, items }));
}

export async function getPublicExternalLinks() {
  return db
    .select()
    .from(externalLinks)
    .where(eq(externalLinks.isActive, true))
    .orderBy(asc(externalLinks.sortOrder), asc(externalLinks.id));
}

/**
 * Fetches public store items WITHOUT exposing `downloadUrl` to unauthenticated/non-owner users.
 */
export async function getPublicStoreItems() {
  const rows = await db
    .select({
      id: storeItems.id,
      slug: storeItems.slug,
      title: storeItems.title,
      category: storeItems.category,
      coverUrl: storeItems.coverUrl,
      version: storeItems.version,
      fileSize: storeItems.fileSize,
      description: storeItems.description,
      features: storeItems.features,
      priceCents: storeItems.priceCents,
      salesCount: storeItems.salesCount,
      createdAt: storeItems.createdAt,
    })
    .from(storeItems)
    .where(eq(storeItems.isActive, true))
    .orderBy(desc(storeItems.createdAt), desc(storeItems.id));

  return rows.map((r) => ({
    ...r,
    createdAt: r.createdAt.toISOString(),
  }));
}

export async function getSectionCounts(): Promise<Record<string, number>> {
  const rows = await db
    .select({
      section: posts.section,
      count: sql<number>`COUNT(*)::int`,
    })
    .from(posts)
    .where(eq(posts.status, "published"))
    .groupBy(posts.section);

  const counts: Record<string, number> = {};
  for (const r of rows) {
    counts[r.section] = Number(r.count);
  }
  return counts;
}
