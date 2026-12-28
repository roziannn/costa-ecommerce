ALTER TABLE "CORE_Roles"
ADD COLUMN IF NOT EXISTS "created_by" varchar(255);
