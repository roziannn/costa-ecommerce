import { index, numeric, pgTable, timestamp, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";
import { stores } from "./core";
import { productVariants } from "./catalog";
import { orders } from "./orders";

export const inventories = pgTable("CORE_Inventories", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  variantId: uuid("variant_id").notNull().references(() => productVariants.id, { onDelete: "cascade" }),
  locationCode: varchar("location_code", { length: 80 }).default("default").notNull(),
  quantityOnHand: numeric("quantity_on_hand", { precision: 18, scale: 3 }).default("0").notNull(),
  quantityReserved: numeric("quantity_reserved", { precision: 18, scale: 3 }).default("0").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [uniqueIndex("CORE_Inventories_store_variant_location_uq").on(t.storeId, t.variantId, t.locationCode), index("CORE_Inventories_store_idx").on(t.storeId)]);

export const inventoryMovements = pgTable("CORE_InventoryMovements", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  inventoryId: uuid("inventory_id").notNull().references(() => inventories.id, { onDelete: "cascade" }),
  movementType: varchar("movement_type", { length: 32 }).notNull(), quantityDelta: numeric("quantity_delta", { precision: 18, scale: 3 }).notNull(),
  referenceType: varchar("reference_type", { length: 40 }), referenceId: uuid("reference_id"), note: varchar("note", { length: 500 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("CORE_InventoryMovements_store_inventory_date_idx").on(t.storeId, t.inventoryId, t.createdAt)]);

export const stockReservations = pgTable("CORE_StockReservations", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  inventoryId: uuid("inventory_id").notNull().references(() => inventories.id, { onDelete: "cascade" }),
  orderId: uuid("order_id").references(() => orders.id, { onDelete: "set null" }), quantity: numeric("quantity", { precision: 18, scale: 3 }).notNull(),
  status: varchar("status", { length: 24 }).default("reserved").notNull(), expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("CORE_StockReservations_store_status_expiry_idx").on(t.storeId, t.status, t.expiresAt)]);
