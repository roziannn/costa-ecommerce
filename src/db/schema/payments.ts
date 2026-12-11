import { boolean, index, jsonb, numeric, pgTable, text, timestamp, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";
import { stores } from "./core";
import { orders } from "./orders";

const ts = { createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(), updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull() };

export const paymentProviders = pgTable("CORE_PaymentProviders", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  code: varchar("code", { length: 60 }).notNull(), displayName: varchar("display_name", { length: 120 }).notNull(),
  isActive: boolean("is_active").default(false).notNull(), config: jsonb("config").default({}).notNull(), ...ts,
}, (t) => [uniqueIndex("CORE_PaymentProviders_store_code_uq").on(t.storeId, t.code)]);

export const paymentMethods = pgTable("CORE_PaymentMethods", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  providerId: uuid("provider_id").references(() => paymentProviders.id, { onDelete: "set null" }),
  code: varchar("code", { length: 60 }).notNull(), name: varchar("name", { length: 120 }).notNull(), methodType: varchar("method_type", { length: 32 }).notNull(),
  instructions: text("instructions"), isActive: boolean("is_active").default(true).notNull(), sortOrder: numeric("sort_order", { precision: 10, scale: 0 }).default("0").notNull(), ...ts,
}, (t) => [uniqueIndex("CORE_PaymentMethods_store_code_uq").on(t.storeId, t.code), index("CORE_PaymentMethods_store_active_idx").on(t.storeId, t.isActive)]);

export const payments = pgTable("CORE_Payments", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "restrict" }),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "restrict" }), paymentMethodId: uuid("payment_method_id").references(() => paymentMethods.id, { onDelete: "set null" }),
  status: varchar("status", { length: 24 }).default("pending").notNull(), amount: numeric("amount", { precision: 18, scale: 2 }).notNull(),
  currencyCode: varchar("currency_code", { length: 3 }).notNull(), paidAt: timestamp("paid_at", { withTimezone: true }), ...ts,
}, (t) => [index("CORE_Payments_store_status_idx").on(t.storeId, t.status), index("CORE_Payments_order_idx").on(t.orderId)]);

export const paymentTransactions = pgTable("CORE_PaymentTransactions", {
  id: uuid("id").defaultRandom().primaryKey(), paymentId: uuid("payment_id").notNull().references(() => payments.id, { onDelete: "cascade" }),
  providerTransactionId: varchar("provider_transaction_id", { length: 180 }), idempotencyKey: varchar("idempotency_key", { length: 180 }),
  status: varchar("status", { length: 32 }).notNull(), amount: numeric("amount", { precision: 18, scale: 2 }).notNull(),
  rawResponse: jsonb("raw_response"), createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [uniqueIndex("CORE_PaymentTransactions_idempotency_uq").on(t.idempotencyKey), index("CORE_PaymentTransactions_payment_idx").on(t.paymentId)]);

export const paymentProofs = pgTable("CORE_PaymentProofs", {
  id: uuid("id").defaultRandom().primaryKey(), paymentId: uuid("payment_id").notNull().references(() => payments.id, { onDelete: "cascade" }),
  fileUrl: text("file_url").notNull(), submittedAt: timestamp("submitted_at", { withTimezone: true }).defaultNow().notNull(),
  verifiedAt: timestamp("verified_at", { withTimezone: true }), verifiedBy: uuid("verified_by"), status: varchar("status", { length: 24 }).default("pending").notNull(),
}, (t) => [index("CORE_PaymentProofs_payment_idx").on(t.paymentId)]);

export const refunds = pgTable("CORE_Refunds", {
  id: uuid("id").defaultRandom().primaryKey(), paymentId: uuid("payment_id").notNull().references(() => payments.id, { onDelete: "restrict" }),
  amount: numeric("amount", { precision: 18, scale: 2 }).notNull(), currencyCode: varchar("currency_code", { length: 3 }).notNull(),
  status: varchar("status", { length: 24 }).default("requested").notNull(), reason: text("reason"), providerRefundId: varchar("provider_refund_id", { length: 180 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(), updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("CORE_Refunds_payment_idx").on(t.paymentId)]);
