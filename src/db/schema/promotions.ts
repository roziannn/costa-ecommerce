import { boolean, index, numeric, pgTable, timestamp, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";
import { stores } from "./core";
import { customers } from "./customers";
import { orders } from "./orders";

const ts = { createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(), updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull() };

export const discounts = pgTable("CORE_Discounts", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 140 }).notNull(), discountType: varchar("discount_type", { length: 24 }).notNull(),
  value: numeric("value", { precision: 18, scale: 2 }).notNull(), startsAt: timestamp("starts_at", { withTimezone: true }), endsAt: timestamp("ends_at", { withTimezone: true }),
  isActive: boolean("is_active").default(true).notNull(), ...ts,
}, (t) => [index("CORE_Discounts_store_active_idx").on(t.storeId, t.isActive)]);

export const vouchers = pgTable("CORE_Vouchers", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  code: varchar("code", { length: 80 }).notNull(), minOrderAmount: numeric("min_order_amount", { precision: 18, scale: 2 }), maxOrderAmount: numeric("max_order_amount", { precision: 18, scale: 2 }), discountType: varchar("discount_type", { length: 24 }).notNull(),
  value: numeric("value", { precision: 18, scale: 2 }).notNull(), usageLimit: numeric("usage_limit", { precision: 12, scale: 0 }),
  usageCount: numeric("usage_count", { precision: 12, scale: 0 }).default("0").notNull(), startsAt: timestamp("starts_at", { withTimezone: true }),
  endsAt: timestamp("ends_at", { withTimezone: true }), isActive: boolean("is_active").default(true).notNull(), ...ts,
}, (t) => [uniqueIndex("CORE_Vouchers_store_code_uq").on(t.storeId, t.code), index("CORE_Vouchers_store_active_idx").on(t.storeId, t.isActive)]);

export const voucherUsages = pgTable("CORE_VoucherUsages", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  voucherId: uuid("voucher_id").notNull().references(() => vouchers.id, { onDelete: "restrict" }),
  customerId: uuid("customer_id").references(() => customers.id, { onDelete: "set null" }), orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "restrict" }),
  discountAmount: numeric("discount_amount", { precision: 18, scale: 2 }).notNull(), createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [uniqueIndex("CORE_VoucherUsages_order_uq").on(t.orderId), index("CORE_VoucherUsages_store_voucher_idx").on(t.storeId, t.voucherId)]);
