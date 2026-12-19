CREATE INDEX IF NOT EXISTS "CORE_StockReservations_order_status_idx"
  ON "CORE_StockReservations" ("order_id", "status");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "CORE_VoucherUsages_voucher_order_idx"
  ON "CORE_VoucherUsages" ("voucher_id", "order_id");
