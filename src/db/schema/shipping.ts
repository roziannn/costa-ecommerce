import { boolean, index, jsonb, numeric, pgTable, text, timestamp, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";
import { stores } from "./core";
import { orders } from "./orders";

const ts = { createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(), updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull() };

export const shippingCouriers = pgTable("CORE_ShippingCouriers", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  code: varchar("code", { length: 60 }).notNull(), name: varchar("name", { length: 120 }).notNull(), integrationType: varchar("integration_type", { length: 24 }).default("manual").notNull(),
  isActive: boolean("is_active").default(true).notNull(), config: jsonb("config").default({}).notNull(), ...ts,
}, (t) => [uniqueIndex("CORE_ShippingCouriers_store_code_uq").on(t.storeId, t.code)]);

export const shippingServices = pgTable("CORE_ShippingServices", {
  id: uuid("id").defaultRandom().primaryKey(), courierId: uuid("courier_id").notNull().references(() => shippingCouriers.id, { onDelete: "cascade" }),
  code: varchar("code", { length: 60 }).notNull(), name: varchar("name", { length: 120 }).notNull(), estimatedDays: varchar("estimated_days", { length: 40 }),
  isActive: boolean("is_active").default(true).notNull(), ...ts,
}, (t) => [uniqueIndex("CORE_ShippingServices_courier_code_uq").on(t.courierId, t.code)]);

export const shippingRates = pgTable("CORE_ShippingRates", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  serviceId: uuid("service_id").notNull().references(() => shippingServices.id, { onDelete: "cascade" }),
  originCode: varchar("origin_code", { length: 40 }).notNull(), destinationCode: varchar("destination_code", { length: 40 }).notNull(),
  weightFrom: numeric("weight_from", { precision: 12, scale: 3 }).default("0").notNull(), weightTo: numeric("weight_to", { precision: 12, scale: 3 }),
  amount: numeric("amount", { precision: 18, scale: 2 }).notNull(), currencyCode: varchar("currency_code", { length: 3 }).default("IDR").notNull(), ...ts,
}, (t) => [index("CORE_ShippingRates_store_route_idx").on(t.storeId, t.originCode, t.destinationCode)]);

export const shipments = pgTable("CORE_Shipments", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "restrict" }),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "restrict" }), courierNameSnapshot: varchar("courier_name_snapshot", { length: 120 }).notNull(),
  serviceNameSnapshot: varchar("service_name_snapshot", { length: 120 }), shippingCost: numeric("shipping_cost", { precision: 18, scale: 2 }).notNull(),
  currencyCode: varchar("currency_code", { length: 3 }).notNull(), trackingNumber: varchar("tracking_number", { length: 120 }),
  status: varchar("status", { length: 32 }).default("pending").notNull(), shippedAt: timestamp("shipped_at", { withTimezone: true }), deliveredAt: timestamp("delivered_at", { withTimezone: true }), ...ts,
}, (t) => [uniqueIndex("CORE_Shipments_order_uq").on(t.orderId), index("CORE_Shipments_store_status_idx").on(t.storeId, t.status)]);

export const shipmentTrackingHistories = pgTable("CORE_ShipmentTrackingHistories", {
  id: uuid("id").defaultRandom().primaryKey(), shipmentId: uuid("shipment_id").notNull().references(() => shipments.id, { onDelete: "cascade" }),
  status: varchar("status", { length: 32 }).notNull(), description: text("description"), location: varchar("location", { length: 180 }),
  occurredAt: timestamp("occurred_at", { withTimezone: true }).defaultNow().notNull(), createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("CORE_ShipmentTrackingHistories_shipment_date_idx").on(t.shipmentId, t.occurredAt)]);
