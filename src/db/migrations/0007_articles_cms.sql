CREATE TABLE IF NOT EXISTS "CORE_Articles" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "title" varchar(220) NOT NULL,
  "slug" varchar(240) NOT NULL,
  "category" varchar(100) DEFAULT 'Inspiration' NOT NULL,
  "excerpt" text,
  "content" text NOT NULL,
  "cover_image" text,
  "read_time" varchar(40) DEFAULT '4 menit membaca' NOT NULL,
  "status" varchar(24) DEFAULT 'draft' NOT NULL,
  "published_at" timestamptz,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "CORE_Articles_store_slug_uq" ON "CORE_Articles" ("store_id", "slug");
CREATE INDEX IF NOT EXISTS "CORE_Articles_store_status_idx" ON "CORE_Articles" ("store_id", "status");
CREATE INDEX IF NOT EXISTS "CORE_Articles_store_updated_idx" ON "CORE_Articles" ("store_id", "updated_at");
