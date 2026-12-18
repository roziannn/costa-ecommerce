import { index, jsonb, pgTable, text, timestamp, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";
import { stores, users } from "./core";
import { orders } from "./orders";
import { customers } from "./customers";
import { products } from "./catalog";

export const reviews = pgTable("CORE_Reviews", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  customerId: uuid("customer_id").notNull().references(() => customers.id, { onDelete: "cascade" }),
  rating: varchar("rating", { length: 2 }).notNull(), title: varchar("title", { length: 160 }), body: text("body"),
  status: varchar("status", { length: 24 }).default("pending").notNull(), createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("CORE_Reviews_store_product_status_idx").on(t.storeId, t.productId, t.status)]);

export const notifications = pgTable("CORE_Notifications", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").references(() => stores.id, { onDelete: "cascade" }),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
  channel: varchar("channel", { length: 24 }).notNull(), templateCode: varchar("template_code", { length: 100 }).notNull(),
  payload: jsonb("payload").default({}).notNull(), status: varchar("status", { length: 24 }).default("queued").notNull(),
  sentAt: timestamp("sent_at", { withTimezone: true }), createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("CORE_Notifications_user_status_idx").on(t.userId, t.status)]);

export const auditLogs = pgTable("CORE_AuditLogs", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").references(() => stores.id, { onDelete: "set null" }),
  actorUserId: uuid("actor_user_id").references(() => users.id, { onDelete: "set null" }),
  action: varchar("action", { length: 120 }).notNull(), entityType: varchar("entity_type", { length: 120 }).notNull(),
  entityId: uuid("entity_id"), metadata: jsonb("metadata").default({}).notNull(), ipAddress: varchar("ip_address", { length: 64 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("CORE_AuditLogs_store_date_idx").on(t.storeId, t.createdAt), index("CORE_AuditLogs_entity_idx").on(t.entityType, t.entityId)]);

export const storeReports = pgTable("CORE_StoreReports", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  reportType: varchar("report_type", { length: 80 }).notNull(), periodStart: timestamp("period_start", { withTimezone: true }).notNull(),
  periodEnd: timestamp("period_end", { withTimezone: true }).notNull(), data: jsonb("data").default({}).notNull(),
  generatedAt: timestamp("generated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("CORE_StoreReports_store_type_period_idx").on(t.storeId, t.reportType, t.periodStart)]);


export const orderRatings = pgTable("CORE_OrderRatings", {
  id: uuid("id").defaultRandom().primaryKey(),
  storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  customerEmail: varchar("customer_email", { length: 255 }).notNull(),
  rating: varchar("rating", { length: 1 }).notNull(),
  comment: text("comment"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [uniqueIndex("CORE_OrderRatings_order_uq").on(t.orderId), index("CORE_OrderRatings_store_date_idx").on(t.storeId, t.createdAt)]);


export const analyticsEvents = pgTable("CORE_AnalyticsEvents", {
  id: uuid("id").defaultRandom().primaryKey(),
  storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  visitorId: varchar("visitor_id", { length: 64 }).notNull(),
  sessionId: varchar("session_id", { length: 64 }).notNull(),
  eventName: varchar("event_name", { length: 64 }).notNull().default("page_view"),
  pagePath: text("page_path").notNull(),
  pageTitle: text("page_title"),
  referrer: text("referrer"),
  source: varchar("source", { length: 160 }),
  medium: varchar("medium", { length: 120 }),
  campaign: varchar("campaign", { length: 180 }),
  deviceType: varchar("device_type", { length: 24 }),
  browser: varchar("browser", { length: 80 }),
  operatingSystem: varchar("operating_system", { length: 80 }),
  country: varchar("country", { length: 2 }),
  region: varchar("region", { length: 120 }),
  metadata: jsonb("metadata").default({}).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("CORE_AnalyticsEvents_store_date_idx").on(t.storeId, t.createdAt),
  index("CORE_AnalyticsEvents_store_visitor_idx").on(t.storeId, t.visitorId, t.createdAt),
  index("CORE_AnalyticsEvents_store_session_idx").on(t.storeId, t.sessionId, t.createdAt),
  index("CORE_AnalyticsEvents_store_path_idx").on(t.storeId, t.pagePath),
]);
