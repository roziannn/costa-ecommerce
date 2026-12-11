import { index, numeric, pgTable, timestamp, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";
import { stores } from "./core";
import { customers } from "./customers";
import { productVariants } from "./catalog";

export const carts = pgTable("CORE_Carts", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  customerId: uuid("customer_id").references(() => customers.id, { onDelete: "set null" }), guestTokenHash: varchar("guest_token_hash", { length: 128 }),
  status: varchar("status", { length: 24 }).default("active").notNull(), expiresAt: timestamp("expires_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(), updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [uniqueIndex("CORE_Carts_guest_token_uq").on(t.guestTokenHash), index("CORE_Carts_store_customer_idx").on(t.storeId, t.customerId)]);

export const cartItems = pgTable("CORE_CartItems", {
  id: uuid("id").defaultRandom().primaryKey(), cartId: uuid("cart_id").notNull().references(() => carts.id, { onDelete: "cascade" }),
  variantId: uuid("variant_id").notNull().references(() => productVariants.id, { onDelete: "cascade" }),
  quantity: numeric("quantity", { precision: 18, scale: 3 }).default("1").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(), updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [uniqueIndex("CORE_CartItems_cart_variant_uq").on(t.cartId, t.variantId)]);
