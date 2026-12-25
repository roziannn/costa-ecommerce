ALTER TABLE "CORE_CustomerAddresses"
ADD COLUMN IF NOT EXISTS "district" varchar(120);
