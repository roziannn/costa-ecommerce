CREATE TABLE "CORE_ProductDiscounts" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "product_id" uuid NOT NULL REFERENCES "CORE_Products"("id") ON DELETE CASCADE,
  "discount_percent" numeric(5, 2) NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "CORE_ProductDiscounts_percent_check" CHECK ("discount_percent" >= 1 AND "discount_percent" <= 99)
);
CREATE UNIQUE INDEX "CORE_ProductDiscounts_product_uq" ON "CORE_ProductDiscounts" ("product_id");
CREATE INDEX "CORE_ProductDiscounts_store_active_idx" ON "CORE_ProductDiscounts" ("store_id", "is_active");

-- Preserve existing product promotions while moving discount data into its own table.
INSERT INTO "CORE_ProductDiscounts" ("store_id", "product_id", "discount_percent", "is_active")
SELECT pv."store_id", pv."product_id",
  ROUND((1 - pv."price" / pv."compare_at_price") * 100, 2), true
FROM "CORE_ProductVariants" pv
WHERE pv."compare_at_price" IS NOT NULL AND pv."compare_at_price" > pv."price"
ON CONFLICT ("product_id") DO NOTHING;

UPDATE "CORE_ProductVariants"
SET "price" = "compare_at_price", "compare_at_price" = NULL
WHERE "compare_at_price" IS NOT NULL AND "compare_at_price" > "price";
