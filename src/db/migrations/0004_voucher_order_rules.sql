ALTER TABLE "CORE_Vouchers"
  ADD COLUMN "min_order_amount" numeric(18,2),
  ADD COLUMN "max_order_amount" numeric(18,2);

ALTER TABLE "CORE_Vouchers"
  ADD CONSTRAINT "CORE_Vouchers_min_order_nonnegative_chk"
    CHECK ("min_order_amount" IS NULL OR "min_order_amount" >= 0),
  ADD CONSTRAINT "CORE_Vouchers_max_order_nonnegative_chk"
    CHECK ("max_order_amount" IS NULL OR "max_order_amount" >= 0),
  ADD CONSTRAINT "CORE_Vouchers_order_range_chk"
    CHECK ("min_order_amount" IS NULL OR "max_order_amount" IS NULL OR "max_order_amount" >= "min_order_amount");
