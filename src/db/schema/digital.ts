import { index, pgTable, timestamp, uuid, varchar, text } from "drizzle-orm/pg-core";
import { stores } from "./core";
import { products } from "./catalog";
import { customers } from "./customers";
import { orders } from "./orders";

export const digitalProductFiles = pgTable("CORE_DigitalProductFiles", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  storageKey: text("storage_key").notNull(), fileName: varchar("file_name", { length: 255 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("CORE_DigitalProductFiles_store_product_idx").on(t.storeId, t.productId)]);

export const digitalProductLicenses = pgTable("CORE_DigitalProductLicenses", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  customerId: uuid("customer_id").notNull().references(() => customers.id, { onDelete: "cascade" }),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "restrict" }),
  licenseKeyHash: varchar("license_key_hash", { length: 128 }), status: varchar("status", { length: 24 }).default("active").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("CORE_DigitalProductLicenses_store_customer_idx").on(t.storeId, t.customerId)]);

export const digitalProductDownloads = pgTable("CORE_DigitalProductDownloads", {
  id: uuid("id").defaultRandom().primaryKey(), licenseId: uuid("license_id").notNull().references(() => digitalProductLicenses.id, { onDelete: "cascade" }),
  fileId: uuid("file_id").notNull().references(() => digitalProductFiles.id, { onDelete: "cascade" }),
  downloadedAt: timestamp("downloaded_at", { withTimezone: true }).defaultNow().notNull(), ipAddress: varchar("ip_address", { length: 64 }),
}, (t) => [index("CORE_DigitalProductDownloads_license_date_idx").on(t.licenseId, t.downloadedAt)]);
