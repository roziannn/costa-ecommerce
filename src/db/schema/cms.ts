import { boolean, foreignKey, index, jsonb, pgTable, text, timestamp, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";
import { stores } from "./core";

const ts = { createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(), updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull() };

export const mediaAssets = pgTable("CORE_MediaAssets", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  storageKey: text("storage_key").notNull(), publicUrl: text("public_url"), mimeType: varchar("mime_type", { length: 120 }).notNull(),
  fileName: varchar("file_name", { length: 255 }).notNull(), sizeBytes: varchar("size_bytes", { length: 32 }), altText: varchar("alt_text", { length: 255 }),
  ...ts,
}, (t) => [index("CORE_MediaAssets_store_idx").on(t.storeId)]);

export const pages = pgTable("CORE_Pages", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 180 }).notNull(), slug: varchar("slug", { length: 200 }).notNull(), status: varchar("status", { length: 24 }).default("draft").notNull(),
  publishedAt: timestamp("published_at", { withTimezone: true }), ...ts,
}, (t) => [uniqueIndex("CORE_Pages_store_slug_uq").on(t.storeId, t.slug), index("CORE_Pages_store_status_idx").on(t.storeId, t.status)]);

export const pageSections = pgTable("CORE_PageSections", {
  id: uuid("id").defaultRandom().primaryKey(), pageId: uuid("page_id").notNull().references(() => pages.id, { onDelete: "cascade" }),
  sectionType: varchar("section_type", { length: 80 }).notNull(), payload: jsonb("payload").default({}).notNull(), mediaAssetId: uuid("media_asset_id").references(() => mediaAssets.id, { onDelete: "set null" }),
  sortOrder: varchar("sort_order", { length: 20 }).default("0").notNull(), isActive: boolean("is_active").default(true).notNull(),
  startsAt: timestamp("starts_at", { withTimezone: true }), endsAt: timestamp("ends_at", { withTimezone: true }), ...ts,
}, (t) => [index("CORE_PageSections_page_order_idx").on(t.pageId, t.sortOrder)]);

export const navigationMenus = pgTable("CORE_NavigationMenus", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  code: varchar("code", { length: 80 }).notNull(), name: varchar("name", { length: 120 }).notNull(), ...ts,
}, (t) => [uniqueIndex("CORE_NavigationMenus_store_code_uq").on(t.storeId, t.code)]);

export const navigationItems = pgTable("CORE_NavigationItems", {
  id: uuid("id").defaultRandom().primaryKey(), menuId: uuid("menu_id").notNull().references(() => navigationMenus.id, { onDelete: "cascade" }),
  parentId: uuid("parent_id"), label: varchar("label", { length: 120 }).notNull(), href: text("href").notNull(),
  sortOrder: varchar("sort_order", { length: 20 }).default("0").notNull(), isActive: boolean("is_active").default(true).notNull(), ...ts,
}, (t) => [index("CORE_NavigationItems_menu_order_idx").on(t.menuId, t.sortOrder), foreignKey({ columns: [t.parentId], foreignColumns: [t.id], name: "CORE_NavigationItems_parent_fk" }).onDelete("cascade")]);


export const articles = pgTable("CORE_Articles", {
  id: uuid("id").defaultRandom().primaryKey(),
  storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 220 }).notNull(),
  slug: varchar("slug", { length: 240 }).notNull(),
  category: varchar("category", { length: 100 }).notNull().default("Inspiration"),
  excerpt: text("excerpt"),
  content: text("content").notNull(),
  coverImage: text("cover_image"),
  readTime: varchar("read_time", { length: 40 }).default("4 menit membaca").notNull(),
  status: varchar("status", { length: 24 }).default("draft").notNull(),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  uniqueIndex("CORE_Articles_store_slug_uq").on(t.storeId, t.slug),
  index("CORE_Articles_store_status_idx").on(t.storeId, t.status),
  index("CORE_Articles_store_updated_idx").on(t.storeId, t.updatedAt),
]);


export const articleCategories = pgTable("CORE_ArticleCategories", {
  id: uuid("id").defaultRandom().primaryKey(),
  storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 100 }).notNull(),
  slug: varchar("slug", { length: 120 }).notNull(),
  description: text("description"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  uniqueIndex("CORE_ArticleCategories_store_slug_uq").on(t.storeId, t.slug),
  index("CORE_ArticleCategories_store_idx").on(t.storeId),
]);
