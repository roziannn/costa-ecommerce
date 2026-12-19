import { boolean, index, pgTable, text, timestamp, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";
import { stores, users } from "./core";
import { products } from "./catalog";

const ts = { createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(), updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull() };

export const customers = pgTable("CORE_Customers", {
  id: uuid("id").defaultRandom().primaryKey(),
  storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  email: varchar("email", { length: 255 }).notNull(),
  fullName: varchar("full_name", { length: 160 }).notNull(),
  phone: varchar("phone", { length: 32 }),
  status: varchar("status", { length: 24 }).default("active").notNull(),
  ...ts,
}, (t) => [uniqueIndex("CORE_Customers_store_email_uq").on(t.storeId, t.email), uniqueIndex("CORE_Customers_store_user_uq").on(t.storeId, t.userId), index("CORE_Customers_store_idx").on(t.storeId)]);

export const customerAddresses = pgTable("CORE_CustomerAddresses", {
  id: uuid("id").defaultRandom().primaryKey(),
  storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  customerId: uuid("customer_id").notNull().references(() => customers.id, { onDelete: "cascade" }),
  label: varchar("label", { length: 80 }).notNull(),
  recipientName: varchar("recipient_name", { length: 160 }).notNull(),
  phone: varchar("phone", { length: 32 }).notNull(),
  addressLine: text("address_line").notNull(),
  city: varchar("city", { length: 120 }).notNull(),
  district: varchar("district", { length: 120 }),
  province: varchar("province", { length: 120 }).notNull(),
  postalCode: varchar("postal_code", { length: 16 }),
  countryCode: varchar("country_code", { length: 2 }).default("ID").notNull(),
  isDefault: boolean("is_default").default(false).notNull(),
  ...ts,
}, (t) => [index("CORE_CustomerAddresses_store_customer_idx").on(t.storeId, t.customerId)]);

export const wishlists = pgTable("CORE_Wishlists", {
  id: uuid("id").defaultRandom().primaryKey(),
  storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  customerId: uuid("customer_id").notNull().references(() => customers.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 120 }).default("My Wishlist").notNull(),
  ...ts,
}, (t) => [uniqueIndex("CORE_Wishlists_store_customer_name_uq").on(t.storeId, t.customerId, t.name)]);

export const wishlistItems = pgTable("CORE_WishlistItems", {
  id: uuid("id").defaultRandom().primaryKey(),
  wishlistId: uuid("wishlist_id").notNull().references(() => wishlists.id, { onDelete: "cascade" }),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [uniqueIndex("CORE_WishlistItems_wishlist_product_uq").on(t.wishlistId, t.productId)]);
