import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";
import type { PostRequirements, SiteSettingsData } from "@/lib/constants";

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    username: varchar("username", { length: 80 }).notNull().unique(),
    email: varchar("email", { length: 180 }).notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    role: varchar("role", { length: 20 }).notNull().default("visitor"), // visitor | donor | vip | admin
    downloadCredits: integer("download_credits").notNull().default(0),
    totalDonatedCents: integer("total_donated_cents").notNull().default(0),
    vipPlan: varchar("vip_plan", { length: 20 }), // monthly | yearly | lifetime | null
    vipExpiresAt: timestamp("vip_expires_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [index("users_email_idx").on(table.email)]
);

export const sessions = pgTable(
  "sessions",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: varchar("token_hash", { length: 128 }).notNull().unique(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("sessions_user_idx").on(table.userId)]
);

export const posts = pgTable(
  "posts",
  {
    id: serial("id").primaryKey(),
    slug: varchar("slug", { length: 180 }).notNull().unique(),
    title: varchar("title", { length: 220 }).notNull(),
    section: varchar("section", { length: 50 }).notNull(),
    platform: varchar("platform", { length: 120 }).notNull(),
    coverUrl: text("cover_url").notNull(),
    primaryCategory: varchar("primary_category", { length: 80 }).notNull(),
    secondaryCategories: jsonb("secondary_categories")
      .$type<string[]>()
      .notNull()
      .default([]),
    version: varchar("version", { length: 80 }).notNull(),
    language: varchar("language", { length: 120 }).notNull(),
    fileSize: varchar("file_size", { length: 60 }).notNull(),
    shortSummary: text("short_summary").notNull().default(""),
    description: text("description").notNull(),
    requirements: jsonb("requirements")
      .$type<PostRequirements>()
      .notNull()
      .default({}),
    gallery: jsonb("gallery").$type<string[]>().notNull().default([]),
    trailerUrl: text("trailer_url"),
    gameplayUrl: text("gameplay_url"),
    downloadTutorialUrl: text("download_tutorial_url"),
    downloadInstructions: text("download_instructions"),
    installTutorialUrl: text("install_tutorial_url"),
    installInstructions: text("install_instructions"),
    browserGameUrl: text("browser_game_url"),
    featured: boolean("featured").notNull().default(false),
    status: varchar("status", { length: 20 }).notNull().default("published"), // published | draft
    viewsCount: integer("views_count").notNull().default(0),
    downloadsCount: integer("downloads_count").notNull().default(0),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("posts_section_idx").on(table.section),
    index("posts_status_idx").on(table.status),
  ]
);

export const downloadLinks = pgTable(
  "download_links",
  {
    id: serial("id").primaryKey(),
    postId: integer("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    tier: varchar("tier", { length: 20 }).notNull(), // visitor | premium
    hostName: varchar("host_name", { length: 80 }).notNull(),
    label: varchar("label", { length: 140 }).notNull().default(""),
    url: text("url").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    clicksCount: integer("clicks_count").notNull().default(0),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("download_links_post_idx").on(table.postId)]
);

export const downloadLogs = pgTable(
  "download_logs",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    postId: integer("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    linkId: integer("link_id").references(() => downloadLinks.id, {
      onDelete: "set null",
    }),
    postTitle: varchar("post_title", { length: 220 }).notNull(),
    postSlug: varchar("post_slug", { length: 180 }).notNull().default(""),
    hostName: varchar("host_name", { length: 80 }).notNull(),
    tier: varchar("tier", { length: 20 }).notNull(),
    creditSpent: integer("credit_spent").notNull().default(0),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("download_logs_user_idx").on(table.userId)]
);

export const transactions = pgTable(
  "transactions",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: varchar("kind", { length: 30 }).notNull(), // donation | subscription | store | admin_grant
    plan: varchar("plan", { length: 30 }), // monthly | yearly | lifetime | null
    amountCents: integer("amount_cents").notNull().default(0),
    creditsAdded: integer("credits_added").notNull().default(0),
    description: text("description").notNull(),
    paymentMethod: varchar("payment_method", { length: 60 })
      .notNull()
      .default("manual"),
    referenceCode: varchar("reference_code", { length: 120 }),
    storeItemId: integer("store_item_id").references(() => storeItems.id, { onDelete: "set null" }),
    reviewedBy: integer("reviewed_by").references(() => users.id, { onDelete: "set null" }),
    reviewedAt: timestamp("reviewed_at"),
    status: varchar("status", { length: 20 }).notNull().default("pending"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("transactions_user_idx").on(table.userId)]
);

export const cheats = pgTable(
  "cheats",
  {
    id: serial("id").primaryKey(),
    gameName: varchar("game_name", { length: 200 }).notNull(),
    code: varchar("code", { length: 200 }).notNull(),
    purpose: varchar("purpose", { length: 255 }).notNull(),
    description: text("description").notNull().default(""),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("cheats_game_idx").on(table.gameName)]
);

export const upcomingItems = pgTable(
  "upcoming_items",
  {
    id: serial("id").primaryKey(),
    groupName: varchar("group_name", { length: 160 }).notNull(),
    fileName: varchar("file_name", { length: 220 }).notNull(),
    platform: varchar("platform", { length: 120 }).notNull(),
    description: text("description").notNull().default(""),
    status: varchar("status", { length: 30 }).notNull().default("pending"), // pending | in_progress | uploaded
    votesCount: integer("votes_count").notNull().default(0),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("upcoming_group_idx").on(table.groupName)]
);

export const reviews = pgTable(
  "reviews",
  {
    id: serial("id").primaryKey(),
    postId: integer("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    userId: integer("user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    authorName: varchar("author_name", { length: 120 }).notNull(),
    rating: integer("rating").notNull(),
    comment: text("comment").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("reviews_post_idx").on(table.postId)]
);

export const reports = pgTable(
  "reports",
  {
    id: serial("id").primaryKey(),
    postId: integer("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    linkId: integer("link_id").references(() => downloadLinks.id, {
      onDelete: "set null",
    }),
    postTitle: varchar("post_title", { length: 220 }).notNull(),
    postSlug: varchar("post_slug", { length: 180 }).notNull().default(""),
    hostLabel: varchar("host_label", { length: 120 }),
    reporterName: varchar("reporter_name", { length: 120 })
      .notNull()
      .default("Visitante"),
    reason: varchar("reason", { length: 60 }).notNull(),
    message: text("message").notNull(),
    status: varchar("status", { length: 20 }).notNull().default("open"), // open | resolved | dismissed
    adminNote: text("admin_note"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [index("reports_status_idx").on(table.status)]
);

export const contactMessages = pgTable("contact_messages", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 140 }).notNull(),
  contact: varchar("contact", { length: 180 }).notNull(),
  message: text("message").notNull(),
  status: varchar("status", { length: 20 }).notNull().default("unread"), // unread | read | replied
  adminNote: text("admin_note"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const externalLinks = pgTable("external_links", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 160 }).notNull(),
  url: text("url").notNull(),
  description: text("description").notNull(),
  category: varchar("category", { length: 80 }).notNull().default("Recomendada"),
  badge: varchar("badge", { length: 40 }),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const storeItems = pgTable("store_items", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 180 }).notNull().unique(),
  title: varchar("title", { length: 200 }).notNull(),
  category: varchar("category", { length: 100 }).notNull(),
  coverUrl: text("cover_url").notNull(),
  version: varchar("version", { length: 80 }).notNull().default("1.0"),
  fileSize: varchar("file_size", { length: 60 }).notNull().default("N/A"),
  description: text("description").notNull(),
  features: jsonb("features").$type<string[]>().notNull().default([]),
  priceCents: integer("price_cents").notNull(),
  downloadUrl: text("download_url").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  salesCount: integer("sales_count").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const storeOrders = pgTable(
  "store_orders",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    itemId: integer("item_id")
      .notNull()
      .references(() => storeItems.id, { onDelete: "cascade" }),
    itemTitle: varchar("item_title", { length: 200 }).notNull(),
    amountCents: integer("amount_cents").notNull(),
    paymentMethod: varchar("payment_method", { length: 60 })
      .notNull()
      .default("manual"),
    status: varchar("status", { length: 20 }).notNull().default("paid"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("store_orders_user_idx").on(table.userId)]
);

export const staticPages = pgTable("static_pages", {
  slug: varchar("slug", { length: 80 }).primaryKey(),
  title: varchar("title", { length: 180 }).notNull(),
  subtitle: varchar("subtitle", { length: 255 }).notNull().default(""),
  content: text("content").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const siteSettings = pgTable("site_settings", {
  id: integer("id").primaryKey().default(1),
  data: jsonb("data").$type<SiteSettingsData>().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
