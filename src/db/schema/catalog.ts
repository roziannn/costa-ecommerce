import { boolean, foreignKey, index, jsonb, numeric, pgTable, text, timestamp, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";
import { stores } from "./core";

const ts = { createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(), updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull() };

export const brands = pgTable("CORE_Brands", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 120 }).notNull(), slug: varchar("slug", { length: 140 }).notNull(), ...ts,
}, (t) => [uniqueIndex("CORE_Brands_store_slug_uq").on(t.storeId, t.slug), index("CORE_Brands_store_idx").on(t.storeId)]);

export const categories = pgTable("CORE_Categories", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  parentId: uuid("parent_id"), name: varchar("name", { length: 140 }).notNull(), slug: varchar("slug", { length: 160 }).notNull(),
  description: text("description"), sortOrder: numeric("sort_order", { precision: 10, scale: 0 }).default("0").notNull(), isActive: boolean("is_active").default(true).notNull(), ...ts,
}, (t) => [uniqueIndex("CORE_Categories_store_slug_uq").on(t.storeId, t.slug), index("CORE_Categories_store_parent_idx").on(t.storeId, t.parentId), foreignKey({ columns: [t.parentId], foreignColumns: [t.id], name: "CORE_Categories_parent_fk" }).onDelete("set null")]);

export const products = pgTable("CORE_Products", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  brandId: uuid("brand_id").references(() => brands.id, { onDelete: "set null" }), name: varchar("name", { length: 220 }).notNull(),
  slug: varchar("slug", { length: 240 }).notNull(), productType: varchar("product_type", { length: 20 }).default("physical").notNull(),
  description: text("description"), weightGram: numeric("weight_gram", { precision: 10, scale: 0 }).default("1000").notNull(), status: varchar("status", { length: 24 }).default("draft").notNull(),
  isFeatured: boolean("is_featured").default(false).notNull(), ...ts,
}, (t) => [uniqueIndex("CORE_Products_store_slug_uq").on(t.storeId, t.slug), index("CORE_Products_store_status_idx").on(t.storeId, t.status), index("CORE_Products_store_brand_idx").on(t.storeId, t.brandId)]);

export const productVariants = pgTable("CORE_ProductVariants", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  sku: varchar("sku", { length: 100 }).notNull(), name: varchar("name", { length: 160 }).notNull(),
  price: numeric("price", { precision: 18, scale: 2 }).notNull(), compareAtPrice: numeric("compare_at_price", { precision: 18, scale: 2 }),
  currencyCode: varchar("currency_code", { length: 3 }).default("IDR").notNull(), isDefault: boolean("is_default").default(false).notNull(),
  isActive: boolean("is_active").default(true).notNull(), ...ts,
}, (t) => [uniqueIndex("CORE_ProductVariants_store_sku_uq").on(t.storeId, t.sku), index("CORE_ProductVariants_store_product_idx").on(t.storeId, t.productId)]);

export const productDiscounts = pgTable("CORE_ProductDiscounts", {
  id: uuid("id").defaultRandom().primaryKey(),
  storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  discountPercent: numeric("discount_percent", { precision: 5, scale: 2 }).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  ...ts,
}, (t) => [
  uniqueIndex("CORE_ProductDiscounts_product_uq").on(t.productId),
  index("CORE_ProductDiscounts_store_active_idx").on(t.storeId, t.isActive),
]);

export const productImages = pgTable("CORE_ProductImages", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  variantId: uuid("variant_id").references(() => productVariants.id, { onDelete: "cascade" }),
  url: text("url").notNull(), altText: varchar("alt_text", { length: 255 }), sortOrder: numeric("sort_order", { precision: 10, scale: 0 }).default("0").notNull(),
  ...ts,
}, (t) => [index("CORE_ProductImages_store_product_idx").on(t.storeId, t.productId), index("CORE_ProductImages_variant_idx").on(t.storeId, t.productId, t.variantId)]);

export const productAttributes = pgTable("CORE_ProductAttributes", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 100 }).notNull(), code: varchar("code", { length: 100 }).notNull(), ...ts,
}, (t) => [uniqueIndex("CORE_ProductAttributes_store_code_uq").on(t.storeId, t.code)]);

export const productAttributeValues = pgTable("CORE_ProductAttributeValues", {
  id: uuid("id").defaultRandom().primaryKey(), attributeId: uuid("attribute_id").notNull().references(() => productAttributes.id, { onDelete: "cascade" }),
  value: varchar("value", { length: 160 }).notNull(), ...ts,
}, (t) => [uniqueIndex("CORE_ProductAttributeValues_attribute_value_uq").on(t.attributeId, t.value)]);

export const productCategories = pgTable("CORE_ProductCategories", {
  id: uuid("id").defaultRandom().primaryKey(), productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  categoryId: uuid("category_id").notNull().references(() => categories.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [uniqueIndex("CORE_ProductCategories_product_category_uq").on(t.productId, t.categoryId)]);
