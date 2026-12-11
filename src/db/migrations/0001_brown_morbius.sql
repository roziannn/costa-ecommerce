ALTER TABLE "CORE_Users"
ADD COLUMN "clerk_user_id" varchar(255);

--> statement-breakpoint

CREATE UNIQUE INDEX "CORE_Users_clerk_user_id_uq"
ON "CORE_Users" USING btree ("clerk_user_id");
