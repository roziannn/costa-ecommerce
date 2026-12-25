CREATE TABLE IF NOT EXISTS "CORE_OrderEmailNotifications" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "order_id" uuid NOT NULL REFERENCES "CORE_Orders"("id") ON DELETE CASCADE,
  "channel" varchar(24) NOT NULL DEFAULT 'email',
  "event_code" varchar(64) NOT NULL,
  "recipient_email" varchar(255) NOT NULL,
  "idempotency_key" varchar(180) NOT NULL,
  "payload" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "status" varchar(24) NOT NULL DEFAULT 'queued',
  "provider_message_id" varchar(255),
  "error_message" text,
  "attempt_count" integer NOT NULL DEFAULT 0,
  "last_attempt_at" timestamptz,
  "sent_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS "CORE_OrderEmailNotifications_idempotency_uq"
  ON "CORE_OrderEmailNotifications" ("idempotency_key");
CREATE INDEX IF NOT EXISTS "CORE_OrderEmailNotifications_store_status_date_idx"
  ON "CORE_OrderEmailNotifications" ("store_id", "status", "created_at");
CREATE INDEX IF NOT EXISTS "CORE_OrderEmailNotifications_order_date_idx"
  ON "CORE_OrderEmailNotifications" ("order_id", "created_at");
