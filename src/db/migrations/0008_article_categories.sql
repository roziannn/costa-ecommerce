CREATE TABLE IF NOT EXISTS "CORE_ArticleCategories" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "name" varchar(100) NOT NULL,
  "slug" varchar(120) NOT NULL,
  "description" text,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "CORE_ArticleCategories_store_slug_uq" ON "CORE_ArticleCategories" ("store_id", "slug");
CREATE INDEX IF NOT EXISTS "CORE_ArticleCategories_store_idx" ON "CORE_ArticleCategories" ("store_id");
