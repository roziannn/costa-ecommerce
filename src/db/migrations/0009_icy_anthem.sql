CREATE TABLE "CORE_ProductDiscounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"discount_percent" numeric(5, 2) NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "CORE_ArticleCategories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"name" varchar(100) NOT NULL,
	"slug" varchar(120) NOT NULL,
	"description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "CORE_Articles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"title" varchar(220) NOT NULL,
	"slug" varchar(240) NOT NULL,
	"category" varchar(100) DEFAULT 'Inspiration' NOT NULL,
	"excerpt" text,
	"content" text NOT NULL,
	"cover_image" text,
	"read_time" varchar(40) DEFAULT '4 menit membaca' NOT NULL,
	"status" varchar(24) DEFAULT 'draft' NOT NULL,
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "CORE_AnalyticsEvents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"visitor_id" varchar(64) NOT NULL,
	"session_id" varchar(64) NOT NULL,
	"event_name" varchar(64) DEFAULT 'page_view' NOT NULL,
	"page_path" text NOT NULL,
	"page_title" text,
	"referrer" text,
	"source" varchar(160),
	"medium" varchar(120),
	"campaign" varchar(180),
	"device_type" varchar(24),
	"browser" varchar(80),
	"operating_system" varchar(80),
	"country" varchar(2),
	"region" varchar(120),
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "CORE_OrderRatings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"order_id" uuid NOT NULL,
	"customer_email" varchar(255) NOT NULL,
	"rating" varchar(1) NOT NULL,
	"comment" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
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
ALTER TABLE "CORE_Categories" DROP CONSTRAINT "CORE_Categories_parent_id_CORE_Categories_id_fk";
--> statement-breakpoint
ALTER TABLE "CORE_NavigationItems" DROP CONSTRAINT "CORE_NavigationItems_parent_id_CORE_NavigationItems_id_fk";
--> statement-breakpoint
ALTER TABLE "CORE_Products" ADD COLUMN "weight_gram" numeric(10, 0) DEFAULT '1000' NOT NULL;--> statement-breakpoint
ALTER TABLE "CORE_Vouchers" ADD COLUMN "min_order_amount" numeric(18, 2);--> statement-breakpoint
ALTER TABLE "CORE_Vouchers" ADD COLUMN "max_order_amount" numeric(18, 2);--> statement-breakpoint
ALTER TABLE "CORE_ProductDiscounts" ADD CONSTRAINT "CORE_ProductDiscounts_store_id_CORE_Stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."CORE_Stores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "CORE_ProductDiscounts" ADD CONSTRAINT "CORE_ProductDiscounts_product_id_CORE_Products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."CORE_Products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "CORE_ArticleCategories" ADD CONSTRAINT "CORE_ArticleCategories_store_id_CORE_Stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."CORE_Stores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "CORE_Articles" ADD CONSTRAINT "CORE_Articles_store_id_CORE_Stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."CORE_Stores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "CORE_AnalyticsEvents" ADD CONSTRAINT "CORE_AnalyticsEvents_store_id_CORE_Stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."CORE_Stores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "CORE_OrderRatings" ADD CONSTRAINT "CORE_OrderRatings_store_id_CORE_Stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."CORE_Stores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "CORE_OrderRatings" ADD CONSTRAINT "CORE_OrderRatings_order_id_CORE_Orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."CORE_Orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "CORE_HelpFaqs" ADD CONSTRAINT "CORE_HelpFaqs_store_id_CORE_Stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."CORE_Stores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "CORE_ProductDiscounts_product_uq" ON "CORE_ProductDiscounts" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "CORE_ProductDiscounts_store_active_idx" ON "CORE_ProductDiscounts" USING btree ("store_id","is_active");--> statement-breakpoint
CREATE UNIQUE INDEX "CORE_ArticleCategories_store_slug_uq" ON "CORE_ArticleCategories" USING btree ("store_id","slug");--> statement-breakpoint
CREATE INDEX "CORE_ArticleCategories_store_idx" ON "CORE_ArticleCategories" USING btree ("store_id");--> statement-breakpoint
CREATE UNIQUE INDEX "CORE_Articles_store_slug_uq" ON "CORE_Articles" USING btree ("store_id","slug");--> statement-breakpoint
CREATE INDEX "CORE_Articles_store_status_idx" ON "CORE_Articles" USING btree ("store_id","status");--> statement-breakpoint
CREATE INDEX "CORE_Articles_store_updated_idx" ON "CORE_Articles" USING btree ("store_id","updated_at");--> statement-breakpoint
CREATE INDEX "CORE_AnalyticsEvents_store_date_idx" ON "CORE_AnalyticsEvents" USING btree ("store_id","created_at");--> statement-breakpoint
CREATE INDEX "CORE_AnalyticsEvents_store_visitor_idx" ON "CORE_AnalyticsEvents" USING btree ("store_id","visitor_id","created_at");--> statement-breakpoint
CREATE INDEX "CORE_AnalyticsEvents_store_session_idx" ON "CORE_AnalyticsEvents" USING btree ("store_id","session_id","created_at");--> statement-breakpoint
CREATE INDEX "CORE_AnalyticsEvents_store_path_idx" ON "CORE_AnalyticsEvents" USING btree ("store_id","page_path");--> statement-breakpoint
CREATE UNIQUE INDEX "CORE_OrderRatings_order_uq" ON "CORE_OrderRatings" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX "CORE_OrderRatings_store_date_idx" ON "CORE_OrderRatings" USING btree ("store_id","created_at");--> statement-breakpoint
CREATE INDEX "CORE_HelpFaqs_store_active_order_idx" ON "CORE_HelpFaqs" USING btree ("store_id","is_active","sort_order");--> statement-breakpoint
ALTER TABLE "CORE_Categories" ADD CONSTRAINT "CORE_Categories_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."CORE_Categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "CORE_NavigationItems" ADD CONSTRAINT "CORE_NavigationItems_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."CORE_NavigationItems"("id") ON DELETE cascade ON UPDATE no action;