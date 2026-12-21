ALTER TABLE "CORE_ProductImages"
ADD COLUMN "variant_id" uuid REFERENCES "CORE_ProductVariants"("id") ON DELETE CASCADE;

CREATE INDEX "CORE_ProductImages_variant_idx"
ON "CORE_ProductImages" ("store_id", "product_id", "variant_id");
