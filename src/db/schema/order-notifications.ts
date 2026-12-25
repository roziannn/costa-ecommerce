import { index, integer, jsonb, pgTable, text, timestamp, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";
import { stores } from "./core";
import { orders } from "./orders";

/**
 * Transactional email outbox for customer order lifecycle notifications.
 * The idempotency key prevents duplicate emails from repeated provider webhooks.
 */
export const orderEmailNotifications = pgTable("CORE_OrderEmailNotifications", {
  id: uuid("id").defaultRandom().primaryKey(),
  storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  channel: varchar("channel", { length: 24 }).default("email").notNull(),
  eventCode: varchar("event_code", { length: 64 }).notNull(),
  recipientEmail: varchar("recipient_email", { length: 255 }).notNull(),
  idempotencyKey: varchar("idempotency_key", { length: 180 }).notNull(),
  payload: jsonb("payload").default({}).notNull(),
  status: varchar("status", { length: 24 }).default("queued").notNull(),
  providerMessageId: varchar("provider_message_id", { length: 255 }),
  errorMessage: text("error_message"),
  attemptCount: integer("attempt_count").default(0).notNull(),
  lastAttemptAt: timestamp("last_attempt_at", { withTimezone: true }),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  uniqueIndex("CORE_OrderEmailNotifications_idempotency_uq").on(t.idempotencyKey),
  index("CORE_OrderEmailNotifications_store_status_date_idx").on(t.storeId, t.status, t.createdAt),
  index("CORE_OrderEmailNotifications_order_date_idx").on(t.orderId, t.createdAt),
]);
