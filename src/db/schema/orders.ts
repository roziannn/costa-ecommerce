import { index, numeric, pgTable, text, timestamp, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";
import { stores } from "./core";
import { customers } from "./customers";

export const orders = pgTable("CORE_Orders", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "restrict" }),
  customerId: uuid("customer_id").references(() => customers.id, { onDelete: "set null" }),
  orderNumber: varchar("order_number", { length: 64 }).notNull(), customerEmail: varchar("customer_email", { length: 255 }).notNull(),
  status: varchar("status", { length: 32 }).default("pending").notNull(), currencyCode: varchar("currency_code", { length: 3 }).notNull(),
  subtotal: numeric("subtotal", { precision: 18, scale: 2 }).notNull(), discountTotal: numeric("discount_total", { precision: 18, scale: 2 }).default("0").notNull(),
  shippingTotal: numeric("shipping_total", { precision: 18, scale: 2 }).default("0").notNull(), taxTotal: numeric("tax_total", { precision: 18, scale: 2 }).default("0").notNull(),
  grandTotal: numeric("grand_total", { precision: 18, scale: 2 }).notNull(), notes: text("notes"),
  placedAt: timestamp("placed_at", { withTimezone: true }), createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(), updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [uniqueIndex("CORE_Orders_store_number_uq").on(t.storeId, t.orderNumber), index("CORE_Orders_store_status_date_idx").on(t.storeId, t.status, t.createdAt)]);

export const orderItems = pgTable("CORE_OrderItems", {
  id: uuid("id").defaultRandom().primaryKey(), orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  productId: uuid("product_id"), variantId: uuid("variant_id"), productNameSnapshot: varchar("product_name_snapshot", { length: 220 }).notNull(),
  skuSnapshot: varchar("sku_snapshot", { length: 100 }).notNull(), variantSnapshot: text("variant_snapshot"), quantity: numeric("quantity", { precision: 18, scale: 3 }).notNull(),
  unitPrice: numeric("unit_price", { precision: 18, scale: 2 }).notNull(), lineTotal: numeric("line_total", { precision: 18, scale: 2 }).notNull(),
  currencyCode: varchar("currency_code", { length: 3 }).notNull(), createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("CORE_OrderItems_order_idx").on(t.orderId)]);

export const orderAddresses = pgTable("CORE_OrderAddresses", {
  id: uuid("id").defaultRandom().primaryKey(), orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  addressType: varchar("address_type", { length: 16 }).notNull(), recipientName: varchar("recipient_name", { length: 160 }).notNull(),
  phone: varchar("phone", { length: 32 }).notNull(), addressLine: text("address_line").notNull(), city: varchar("city", { length: 120 }).notNull(),
  province: varchar("province", { length: 120 }).notNull(), postalCode: varchar("postal_code", { length: 16 }), countryCode: varchar("country_code", { length: 2 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [uniqueIndex("CORE_OrderAddresses_order_type_uq").on(t.orderId, t.addressType)]);

export const orderStatusHistories = pgTable("CORE_OrderStatusHistories", {
  id: uuid("id").defaultRandom().primaryKey(), orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  fromStatus: varchar("from_status", { length: 32 }), toStatus: varchar("to_status", { length: 32 }).notNull(), note: text("note"),
  actorUserId: uuid("actor_user_id"), createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("CORE_OrderStatusHistories_order_date_idx").on(t.orderId, t.createdAt)]);
