CREATE TABLE "CORE_HelpFaqs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"category" varchar(120) NOT NULL,
	"question" varchar(500) NOT NULL,
	"answer" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "CORE_HelpFaqs" ADD CONSTRAINT "CORE_HelpFaqs_store_id_CORE_Stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."CORE_Stores"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "CORE_HelpFaqs_store_active_order_idx" ON "CORE_HelpFaqs" USING btree ("store_id","is_active","sort_order");
