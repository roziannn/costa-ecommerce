CREATE TABLE IF NOT EXISTS "CORE_OrderRatings" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "order_id" uuid NOT NULL REFERENCES "CORE_Orders"("id") ON DELETE CASCADE,
  "customer_email" varchar(255) NOT NULL,
  "rating" varchar(1) NOT NULL,
  "comment" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "CORE_OrderRatings_order_uq" ON "CORE_OrderRatings" USING btree ("order_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "CORE_OrderRatings_store_date_idx" ON "CORE_OrderRatings" USING btree ("store_id","created_at");
