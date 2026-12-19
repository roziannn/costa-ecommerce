CREATE TABLE IF NOT EXISTS "CORE_AuthTokens" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "CORE_Users"("id") ON DELETE CASCADE,
  "token_hash" text NOT NULL,
  "purpose" varchar(32) NOT NULL,
  "expires_at" timestamptz NOT NULL,
  "consumed_at" timestamptz,
  "created_at" timestamptz DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "CORE_AuthTokens_token_hash_uq" ON "CORE_AuthTokens" ("token_hash");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "CORE_AuthTokens_user_purpose_idx" ON "CORE_AuthTokens" ("user_id", "purpose");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "CORE_AuthTokens_expiry_idx" ON "CORE_AuthTokens" ("expires_at");
