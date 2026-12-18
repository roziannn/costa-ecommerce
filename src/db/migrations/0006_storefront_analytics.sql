CREATE TABLE IF NOT EXISTS "CORE_AnalyticsEvents" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "visitor_id" varchar(64) NOT NULL,
  "session_id" varchar(64) NOT NULL,
  "event_name" varchar(64) DEFAULT 'page_view' NOT NULL,
  "page_path" text NOT NULL,
  "page_title" text,
  "referrer" text,
  "source" varchar(160),
  "medium" varchar(120),
  "campaign" varchar(180),
  "device_type" varchar(24),
  "browser" varchar(80),
  "operating_system" varchar(80),
  "country" varchar(2),
  "region" varchar(120),
  "metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "created_at" timestamptz DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "CORE_AnalyticsEvents_store_date_idx" ON "CORE_AnalyticsEvents" ("store_id", "created_at");
CREATE INDEX IF NOT EXISTS "CORE_AnalyticsEvents_store_visitor_idx" ON "CORE_AnalyticsEvents" ("store_id", "visitor_id", "created_at");
CREATE INDEX IF NOT EXISTS "CORE_AnalyticsEvents_store_session_idx" ON "CORE_AnalyticsEvents" ("store_id", "session_id", "created_at");
CREATE INDEX IF NOT EXISTS "CORE_AnalyticsEvents_store_path_idx" ON "CORE_AnalyticsEvents" ("store_id", "page_path");
