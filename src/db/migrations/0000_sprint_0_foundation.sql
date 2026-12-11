CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS "CORE_Stores" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "name" varchar(160) NOT NULL, "slug" varchar(180) NOT NULL UNIQUE,
  "status" varchar(24) NOT NULL DEFAULT 'active', "default_currency" varchar(3) NOT NULL DEFAULT 'IDR',
  "timezone" varchar(64) NOT NULL DEFAULT 'Asia/Jakarta', "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "CORE_Stores_status_idx" ON "CORE_Stores" ("status");

CREATE TABLE IF NOT EXISTS "CORE_StoreSettings" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "setting_key" varchar(120) NOT NULL, "setting_value" jsonb NOT NULL, "is_public" boolean NOT NULL DEFAULT false,
  "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "CORE_StoreSettings_store_key_uq" UNIQUE ("store_id","setting_key")
);
CREATE INDEX IF NOT EXISTS "CORE_StoreSettings_store_idx" ON "CORE_StoreSettings" ("store_id");

CREATE TABLE IF NOT EXISTS "CORE_StoreDomains" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "hostname" varchar(255) NOT NULL UNIQUE, "is_primary" boolean NOT NULL DEFAULT false, "verified_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "CORE_StoreDomains_store_idx" ON "CORE_StoreDomains" ("store_id");

CREATE TABLE IF NOT EXISTS "CORE_StoreThemes" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "theme_key" varchar(80) NOT NULL, "tokens" jsonb NOT NULL DEFAULT '{}'::jsonb, "is_active" boolean NOT NULL DEFAULT false,
  "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "CORE_StoreThemes_store_key_uq" UNIQUE ("store_id","theme_key")
);
CREATE INDEX IF NOT EXISTS "CORE_StoreThemes_store_idx" ON "CORE_StoreThemes" ("store_id");

CREATE TABLE IF NOT EXISTS "CORE_Users" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "email" varchar(255) NOT NULL UNIQUE, "password_hash" text,
  "full_name" varchar(160), "status" varchar(24) NOT NULL DEFAULT 'active', "email_verified_at" timestamptz,
  "last_login_at" timestamptz, "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "CORE_Users_status_idx" ON "CORE_Users" ("status");

CREATE TABLE IF NOT EXISTS "CORE_Roles" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "store_id" uuid REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "code" varchar(80) NOT NULL, "name" varchar(120) NOT NULL, "description" text, "is_system" boolean NOT NULL DEFAULT false,
  "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "CORE_Roles_store_code_uq" ON "CORE_Roles" ("store_id","code") WHERE "store_id" IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "CORE_Roles_global_code_uq" ON "CORE_Roles" ("code") WHERE "store_id" IS NULL;
CREATE INDEX IF NOT EXISTS "CORE_Roles_store_idx" ON "CORE_Roles" ("store_id");

CREATE TABLE IF NOT EXISTS "CORE_Permissions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "code" varchar(120) NOT NULL UNIQUE, "name" varchar(160) NOT NULL,
  "module" varchar(80) NOT NULL, "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "CORE_Permissions_module_idx" ON "CORE_Permissions" ("module");

CREATE TABLE IF NOT EXISTS "CORE_UserRoles" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "user_id" uuid NOT NULL REFERENCES "CORE_Users"("id") ON DELETE CASCADE,
  "role_id" uuid NOT NULL REFERENCES "CORE_Roles"("id") ON DELETE CASCADE, "store_id" uuid REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "CORE_UserRoles_store_assignment_uq" ON "CORE_UserRoles" ("user_id","role_id","store_id") WHERE "store_id" IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "CORE_UserRoles_global_assignment_uq" ON "CORE_UserRoles" ("user_id","role_id") WHERE "store_id" IS NULL;
CREATE INDEX IF NOT EXISTS "CORE_UserRoles_store_idx" ON "CORE_UserRoles" ("store_id");

CREATE TABLE IF NOT EXISTS "CORE_RolePermissions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "role_id" uuid NOT NULL REFERENCES "CORE_Roles"("id") ON DELETE CASCADE,
  "permission_id" uuid NOT NULL REFERENCES "CORE_Permissions"("id") ON DELETE CASCADE, "created_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "CORE_RolePermissions_role_permission_uq" UNIQUE ("role_id","permission_id")
);

CREATE TABLE IF NOT EXISTS "CORE_Sessions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "user_id" uuid NOT NULL REFERENCES "CORE_Users"("id") ON DELETE CASCADE,
  "token_hash" text NOT NULL UNIQUE, "expires_at" timestamptz NOT NULL, "revoked_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "CORE_Sessions_user_expiry_idx" ON "CORE_Sessions" ("user_id","expires_at");

CREATE TABLE IF NOT EXISTS "CORE_Customers" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "user_id" uuid REFERENCES "CORE_Users"("id") ON DELETE SET NULL, "email" varchar(255) NOT NULL, "full_name" varchar(160) NOT NULL,
  "phone" varchar(32), "status" varchar(24) NOT NULL DEFAULT 'active', "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "CORE_Customers_store_email_uq" UNIQUE ("store_id","email")
);
CREATE UNIQUE INDEX IF NOT EXISTS "CORE_Customers_store_user_uq" ON "CORE_Customers" ("store_id","user_id") WHERE "user_id" IS NOT NULL;
CREATE INDEX IF NOT EXISTS "CORE_Customers_store_idx" ON "CORE_Customers" ("store_id");

CREATE TABLE IF NOT EXISTS "CORE_CustomerAddresses" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "customer_id" uuid NOT NULL REFERENCES "CORE_Customers"("id") ON DELETE CASCADE, "label" varchar(80) NOT NULL,
  "recipient_name" varchar(160) NOT NULL, "phone" varchar(32) NOT NULL, "address_line" text NOT NULL,
  "city" varchar(120) NOT NULL, "province" varchar(120) NOT NULL, "postal_code" varchar(16), "country_code" varchar(2) NOT NULL DEFAULT 'ID',
  "is_default" boolean NOT NULL DEFAULT false, "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "CORE_CustomerAddresses_store_customer_idx" ON "CORE_CustomerAddresses" ("store_id","customer_id");

CREATE TABLE IF NOT EXISTS "CORE_Wishlists" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "customer_id" uuid NOT NULL REFERENCES "CORE_Customers"("id") ON DELETE CASCADE, "name" varchar(120) NOT NULL DEFAULT 'My Wishlist',
  "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "CORE_Wishlists_store_customer_name_uq" UNIQUE ("store_id","customer_id","name")
);

CREATE TABLE IF NOT EXISTS "CORE_Brands" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "name" varchar(120) NOT NULL, "slug" varchar(140) NOT NULL, "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "CORE_Brands_store_slug_uq" UNIQUE ("store_id","slug")
);
CREATE INDEX IF NOT EXISTS "CORE_Brands_store_idx" ON "CORE_Brands" ("store_id");

CREATE TABLE IF NOT EXISTS "CORE_Categories" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "parent_id" uuid REFERENCES "CORE_Categories"("id") ON DELETE SET NULL, "name" varchar(140) NOT NULL, "slug" varchar(160) NOT NULL, "description" text,
  "sort_order" numeric(10,0) NOT NULL DEFAULT 0, "is_active" boolean NOT NULL DEFAULT true,
  "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "CORE_Categories_store_slug_uq" UNIQUE ("store_id","slug")
);
CREATE INDEX IF NOT EXISTS "CORE_Categories_store_parent_idx" ON "CORE_Categories" ("store_id","parent_id");

CREATE TABLE IF NOT EXISTS "CORE_Products" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "brand_id" uuid REFERENCES "CORE_Brands"("id") ON DELETE SET NULL, "name" varchar(220) NOT NULL, "slug" varchar(240) NOT NULL,
  "product_type" varchar(20) NOT NULL DEFAULT 'physical', "description" text, "status" varchar(24) NOT NULL DEFAULT 'draft',
  "is_featured" boolean NOT NULL DEFAULT false, "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "CORE_Products_store_slug_uq" UNIQUE ("store_id","slug")
);
CREATE INDEX IF NOT EXISTS "CORE_Products_store_status_idx" ON "CORE_Products" ("store_id","status");
CREATE INDEX IF NOT EXISTS "CORE_Products_store_brand_idx" ON "CORE_Products" ("store_id","brand_id");

CREATE TABLE IF NOT EXISTS "CORE_ProductVariants" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "product_id" uuid NOT NULL REFERENCES "CORE_Products"("id") ON DELETE CASCADE, "sku" varchar(100) NOT NULL, "name" varchar(160) NOT NULL,
  "price" numeric(18,2) NOT NULL, "compare_at_price" numeric(18,2), "currency_code" varchar(3) NOT NULL DEFAULT 'IDR',
  "is_default" boolean NOT NULL DEFAULT false, "is_active" boolean NOT NULL DEFAULT true,
  "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "CORE_ProductVariants_store_sku_uq" UNIQUE ("store_id","sku")
);
CREATE INDEX IF NOT EXISTS "CORE_ProductVariants_store_product_idx" ON "CORE_ProductVariants" ("store_id","product_id");

CREATE TABLE IF NOT EXISTS "CORE_ProductImages" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "product_id" uuid NOT NULL REFERENCES "CORE_Products"("id") ON DELETE CASCADE, "url" text NOT NULL, "alt_text" varchar(255),
  "sort_order" numeric(10,0) NOT NULL DEFAULT 0, "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "CORE_ProductImages_store_product_idx" ON "CORE_ProductImages" ("store_id","product_id");

CREATE TABLE IF NOT EXISTS "CORE_ProductAttributes" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "name" varchar(100) NOT NULL, "code" varchar(100) NOT NULL, "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "CORE_ProductAttributes_store_code_uq" UNIQUE ("store_id","code")
);
CREATE TABLE IF NOT EXISTS "CORE_ProductAttributeValues" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "attribute_id" uuid NOT NULL REFERENCES "CORE_ProductAttributes"("id") ON DELETE CASCADE,
  "value" varchar(160) NOT NULL, "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "CORE_ProductAttributeValues_attribute_value_uq" UNIQUE ("attribute_id","value")
);
CREATE TABLE IF NOT EXISTS "CORE_ProductCategories" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "product_id" uuid NOT NULL REFERENCES "CORE_Products"("id") ON DELETE CASCADE,
  "category_id" uuid NOT NULL REFERENCES "CORE_Categories"("id") ON DELETE CASCADE, "created_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "CORE_ProductCategories_product_category_uq" UNIQUE ("product_id","category_id")
);

CREATE TABLE IF NOT EXISTS "CORE_WishlistItems" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "wishlist_id" uuid NOT NULL REFERENCES "CORE_Wishlists"("id") ON DELETE CASCADE,
  "product_id" uuid NOT NULL REFERENCES "CORE_Products"("id") ON DELETE CASCADE, "created_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "CORE_WishlistItems_wishlist_product_uq" UNIQUE ("wishlist_id","product_id")
);

CREATE TABLE IF NOT EXISTS "CORE_Inventories" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "variant_id" uuid NOT NULL REFERENCES "CORE_ProductVariants"("id") ON DELETE CASCADE, "location_code" varchar(80) NOT NULL DEFAULT 'default',
  "quantity_on_hand" numeric(18,3) NOT NULL DEFAULT 0, "quantity_reserved" numeric(18,3) NOT NULL DEFAULT 0,
  "updated_at" timestamptz NOT NULL DEFAULT now(), CONSTRAINT "CORE_Inventories_store_variant_location_uq" UNIQUE ("store_id","variant_id","location_code"),
  CONSTRAINT "CORE_Inventories_nonnegative_chk" CHECK ("quantity_on_hand" >= 0 AND "quantity_reserved" >= 0 AND "quantity_reserved" <= "quantity_on_hand")
);
CREATE INDEX IF NOT EXISTS "CORE_Inventories_store_idx" ON "CORE_Inventories" ("store_id");

CREATE TABLE IF NOT EXISTS "CORE_InventoryMovements" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "inventory_id" uuid NOT NULL REFERENCES "CORE_Inventories"("id") ON DELETE CASCADE, "movement_type" varchar(32) NOT NULL,
  "quantity_delta" numeric(18,3) NOT NULL, "reference_type" varchar(40), "reference_id" uuid, "note" varchar(500),
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "CORE_InventoryMovements_store_inventory_date_idx" ON "CORE_InventoryMovements" ("store_id","inventory_id","created_at");

CREATE TABLE IF NOT EXISTS "CORE_StockReservations" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "inventory_id" uuid NOT NULL REFERENCES "CORE_Inventories"("id") ON DELETE CASCADE, "order_id" uuid,
  "quantity" numeric(18,3) NOT NULL, "status" varchar(24) NOT NULL DEFAULT 'reserved', "expires_at" timestamptz NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(), CONSTRAINT "CORE_StockReservations_quantity_chk" CHECK ("quantity" > 0)
);
CREATE INDEX IF NOT EXISTS "CORE_StockReservations_store_status_expiry_idx" ON "CORE_StockReservations" ("store_id","status","expires_at");

CREATE TABLE IF NOT EXISTS "CORE_Carts" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "customer_id" uuid REFERENCES "CORE_Customers"("id") ON DELETE SET NULL, "guest_token_hash" varchar(128),
  "status" varchar(24) NOT NULL DEFAULT 'active', "expires_at" timestamptz, "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now(), CONSTRAINT "CORE_Carts_owner_chk" CHECK (("customer_id" IS NOT NULL)::int + ("guest_token_hash" IS NOT NULL)::int = 1)
);
CREATE UNIQUE INDEX IF NOT EXISTS "CORE_Carts_guest_token_uq" ON "CORE_Carts" ("guest_token_hash") WHERE "guest_token_hash" IS NOT NULL;
CREATE INDEX IF NOT EXISTS "CORE_Carts_store_customer_idx" ON "CORE_Carts" ("store_id","customer_id");

CREATE TABLE IF NOT EXISTS "CORE_CartItems" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "cart_id" uuid NOT NULL REFERENCES "CORE_Carts"("id") ON DELETE CASCADE,
  "variant_id" uuid NOT NULL REFERENCES "CORE_ProductVariants"("id") ON DELETE CASCADE, "quantity" numeric(18,3) NOT NULL DEFAULT 1,
  "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "CORE_CartItems_cart_variant_uq" UNIQUE ("cart_id","variant_id"), CONSTRAINT "CORE_CartItems_quantity_chk" CHECK ("quantity" > 0)
);

CREATE TABLE IF NOT EXISTS "CORE_Orders" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE RESTRICT,
  "customer_id" uuid REFERENCES "CORE_Customers"("id") ON DELETE SET NULL, "order_number" varchar(64) NOT NULL,
  "customer_email" varchar(255) NOT NULL, "status" varchar(32) NOT NULL DEFAULT 'pending', "currency_code" varchar(3) NOT NULL,
  "subtotal" numeric(18,2) NOT NULL, "discount_total" numeric(18,2) NOT NULL DEFAULT 0, "shipping_total" numeric(18,2) NOT NULL DEFAULT 0,
  "tax_total" numeric(18,2) NOT NULL DEFAULT 0, "grand_total" numeric(18,2) NOT NULL, "notes" text, "placed_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "CORE_Orders_store_number_uq" UNIQUE ("store_id","order_number"),
  CONSTRAINT "CORE_Orders_amounts_chk" CHECK ("subtotal" >= 0 AND "discount_total" >= 0 AND "shipping_total" >= 0 AND "tax_total" >= 0 AND "grand_total" >= 0)
);
CREATE INDEX IF NOT EXISTS "CORE_Orders_store_status_date_idx" ON "CORE_Orders" ("store_id","status","created_at");
ALTER TABLE "CORE_StockReservations" ADD CONSTRAINT "CORE_StockReservations_order_fk" FOREIGN KEY ("order_id") REFERENCES "CORE_Orders"("id") ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS "CORE_OrderItems" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "order_id" uuid NOT NULL REFERENCES "CORE_Orders"("id") ON DELETE CASCADE,
  "product_id" uuid, "variant_id" uuid, "product_name_snapshot" varchar(220) NOT NULL, "sku_snapshot" varchar(100) NOT NULL,
  "variant_snapshot" text, "quantity" numeric(18,3) NOT NULL, "unit_price" numeric(18,2) NOT NULL, "line_total" numeric(18,2) NOT NULL,
  "currency_code" varchar(3) NOT NULL, "created_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "CORE_OrderItems_quantity_chk" CHECK ("quantity" > 0)
);
CREATE INDEX IF NOT EXISTS "CORE_OrderItems_order_idx" ON "CORE_OrderItems" ("order_id");

CREATE TABLE IF NOT EXISTS "CORE_OrderAddresses" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "order_id" uuid NOT NULL REFERENCES "CORE_Orders"("id") ON DELETE CASCADE,
  "address_type" varchar(16) NOT NULL, "recipient_name" varchar(160) NOT NULL, "phone" varchar(32) NOT NULL,
  "address_line" text NOT NULL, "city" varchar(120) NOT NULL, "province" varchar(120) NOT NULL, "postal_code" varchar(16),
  "country_code" varchar(2) NOT NULL, "created_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "CORE_OrderAddresses_order_type_uq" UNIQUE ("order_id","address_type")
);

CREATE TABLE IF NOT EXISTS "CORE_OrderStatusHistories" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "order_id" uuid NOT NULL REFERENCES "CORE_Orders"("id") ON DELETE CASCADE,
  "from_status" varchar(32), "to_status" varchar(32) NOT NULL, "note" text, "actor_user_id" uuid,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "CORE_OrderStatusHistories_order_date_idx" ON "CORE_OrderStatusHistories" ("order_id","created_at");

CREATE TABLE IF NOT EXISTS "CORE_PaymentProviders" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "code" varchar(60) NOT NULL, "display_name" varchar(120) NOT NULL, "is_active" boolean NOT NULL DEFAULT false,
  "config" jsonb NOT NULL DEFAULT '{}'::jsonb, "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "CORE_PaymentProviders_store_code_uq" UNIQUE ("store_id","code")
);

CREATE TABLE IF NOT EXISTS "CORE_PaymentMethods" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "provider_id" uuid REFERENCES "CORE_PaymentProviders"("id") ON DELETE SET NULL, "code" varchar(60) NOT NULL,
  "name" varchar(120) NOT NULL, "method_type" varchar(32) NOT NULL, "instructions" text,
  "is_active" boolean NOT NULL DEFAULT true, "sort_order" numeric(10,0) NOT NULL DEFAULT 0,
  "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "CORE_PaymentMethods_store_code_uq" UNIQUE ("store_id","code")
);
CREATE INDEX IF NOT EXISTS "CORE_PaymentMethods_store_active_idx" ON "CORE_PaymentMethods" ("store_id","is_active");

CREATE TABLE IF NOT EXISTS "CORE_Payments" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE RESTRICT,
  "order_id" uuid NOT NULL REFERENCES "CORE_Orders"("id") ON DELETE RESTRICT,
  "payment_method_id" uuid REFERENCES "CORE_PaymentMethods"("id") ON DELETE SET NULL,
  "status" varchar(24) NOT NULL DEFAULT 'pending', "amount" numeric(18,2) NOT NULL, "currency_code" varchar(3) NOT NULL,
  "paid_at" timestamptz, "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "CORE_Payments_store_status_idx" ON "CORE_Payments" ("store_id","status");
CREATE INDEX IF NOT EXISTS "CORE_Payments_order_idx" ON "CORE_Payments" ("order_id");

CREATE TABLE IF NOT EXISTS "CORE_PaymentTransactions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "payment_id" uuid NOT NULL REFERENCES "CORE_Payments"("id") ON DELETE CASCADE,
  "provider_transaction_id" varchar(180), "idempotency_key" varchar(180), "status" varchar(32) NOT NULL,
  "amount" numeric(18,2) NOT NULL, "raw_response" jsonb, "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "CORE_PaymentTransactions_idempotency_uq" ON "CORE_PaymentTransactions" ("idempotency_key") WHERE "idempotency_key" IS NOT NULL;
CREATE INDEX IF NOT EXISTS "CORE_PaymentTransactions_payment_idx" ON "CORE_PaymentTransactions" ("payment_id");

CREATE TABLE IF NOT EXISTS "CORE_PaymentProofs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "payment_id" uuid NOT NULL REFERENCES "CORE_Payments"("id") ON DELETE CASCADE,
  "file_url" text NOT NULL, "submitted_at" timestamptz NOT NULL DEFAULT now(), "verified_at" timestamptz,
  "verified_by" uuid, "status" varchar(24) NOT NULL DEFAULT 'pending'
);
CREATE INDEX IF NOT EXISTS "CORE_PaymentProofs_payment_idx" ON "CORE_PaymentProofs" ("payment_id");

CREATE TABLE IF NOT EXISTS "CORE_Refunds" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "payment_id" uuid NOT NULL REFERENCES "CORE_Payments"("id") ON DELETE RESTRICT,
  "amount" numeric(18,2) NOT NULL, "currency_code" varchar(3) NOT NULL, "status" varchar(24) NOT NULL DEFAULT 'requested',
  "reason" text, "provider_refund_id" varchar(180), "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "CORE_Refunds_payment_idx" ON "CORE_Refunds" ("payment_id");

CREATE TABLE IF NOT EXISTS "CORE_ShippingCouriers" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "code" varchar(60) NOT NULL, "name" varchar(120) NOT NULL, "integration_type" varchar(24) NOT NULL DEFAULT 'manual',
  "is_active" boolean NOT NULL DEFAULT true, "config" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "CORE_ShippingCouriers_store_code_uq" UNIQUE ("store_id","code")
);

CREATE TABLE IF NOT EXISTS "CORE_ShippingServices" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "courier_id" uuid NOT NULL REFERENCES "CORE_ShippingCouriers"("id") ON DELETE CASCADE,
  "code" varchar(60) NOT NULL, "name" varchar(120) NOT NULL, "estimated_days" varchar(40), "is_active" boolean NOT NULL DEFAULT true,
  "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "CORE_ShippingServices_courier_code_uq" UNIQUE ("courier_id","code")
);

CREATE TABLE IF NOT EXISTS "CORE_ShippingRates" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "service_id" uuid NOT NULL REFERENCES "CORE_ShippingServices"("id") ON DELETE CASCADE, "origin_code" varchar(40) NOT NULL,
  "destination_code" varchar(40) NOT NULL, "weight_from" numeric(12,3) NOT NULL DEFAULT 0, "weight_to" numeric(12,3),
  "amount" numeric(18,2) NOT NULL, "currency_code" varchar(3) NOT NULL DEFAULT 'IDR',
  "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "CORE_ShippingRates_store_route_idx" ON "CORE_ShippingRates" ("store_id","origin_code","destination_code");

CREATE TABLE IF NOT EXISTS "CORE_Shipments" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE RESTRICT,
  "order_id" uuid NOT NULL REFERENCES "CORE_Orders"("id") ON DELETE RESTRICT, "courier_name_snapshot" varchar(120) NOT NULL,
  "service_name_snapshot" varchar(120), "shipping_cost" numeric(18,2) NOT NULL, "currency_code" varchar(3) NOT NULL,
  "tracking_number" varchar(120), "status" varchar(32) NOT NULL DEFAULT 'pending', "shipped_at" timestamptz, "delivered_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "CORE_Shipments_order_uq" UNIQUE ("order_id")
);
CREATE INDEX IF NOT EXISTS "CORE_Shipments_store_status_idx" ON "CORE_Shipments" ("store_id","status");

CREATE TABLE IF NOT EXISTS "CORE_ShipmentTrackingHistories" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "shipment_id" uuid NOT NULL REFERENCES "CORE_Shipments"("id") ON DELETE CASCADE,
  "status" varchar(32) NOT NULL, "description" text, "location" varchar(180), "occurred_at" timestamptz NOT NULL DEFAULT now(),
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "CORE_ShipmentTrackingHistories_shipment_date_idx" ON "CORE_ShipmentTrackingHistories" ("shipment_id","occurred_at");

CREATE TABLE IF NOT EXISTS "CORE_MediaAssets" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "storage_key" text NOT NULL, "public_url" text, "mime_type" varchar(120) NOT NULL, "file_name" varchar(255) NOT NULL,
  "size_bytes" varchar(32), "alt_text" varchar(255), "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "CORE_MediaAssets_store_idx" ON "CORE_MediaAssets" ("store_id");

CREATE TABLE IF NOT EXISTS "CORE_Pages" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "title" varchar(180) NOT NULL, "slug" varchar(200) NOT NULL, "status" varchar(24) NOT NULL DEFAULT 'draft',
  "published_at" timestamptz, "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "CORE_Pages_store_slug_uq" UNIQUE ("store_id","slug")
);
CREATE INDEX IF NOT EXISTS "CORE_Pages_store_status_idx" ON "CORE_Pages" ("store_id","status");

CREATE TABLE IF NOT EXISTS "CORE_PageSections" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "page_id" uuid NOT NULL REFERENCES "CORE_Pages"("id") ON DELETE CASCADE,
  "section_type" varchar(80) NOT NULL, "payload" jsonb NOT NULL DEFAULT '{}'::jsonb, "media_asset_id" uuid REFERENCES "CORE_MediaAssets"("id") ON DELETE SET NULL, "sort_order" varchar(20) NOT NULL DEFAULT '0',
  "is_active" boolean NOT NULL DEFAULT true, "starts_at" timestamptz, "ends_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "CORE_PageSections_page_order_idx" ON "CORE_PageSections" ("page_id","sort_order");

CREATE TABLE IF NOT EXISTS "CORE_NavigationMenus" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "code" varchar(80) NOT NULL, "name" varchar(120) NOT NULL, "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now(), CONSTRAINT "CORE_NavigationMenus_store_code_uq" UNIQUE ("store_id","code")
);

CREATE TABLE IF NOT EXISTS "CORE_NavigationItems" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "menu_id" uuid NOT NULL REFERENCES "CORE_NavigationMenus"("id") ON DELETE CASCADE,
  "parent_id" uuid REFERENCES "CORE_NavigationItems"("id") ON DELETE CASCADE, "label" varchar(120) NOT NULL, "href" text NOT NULL, "sort_order" varchar(20) NOT NULL DEFAULT '0',
  "is_active" boolean NOT NULL DEFAULT true, "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "CORE_NavigationItems_menu_order_idx" ON "CORE_NavigationItems" ("menu_id","sort_order");

CREATE TABLE IF NOT EXISTS "CORE_Discounts" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "name" varchar(140) NOT NULL, "discount_type" varchar(24) NOT NULL, "value" numeric(18,2) NOT NULL,
  "starts_at" timestamptz, "ends_at" timestamptz, "is_active" boolean NOT NULL DEFAULT true,
  "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "CORE_Discounts_store_active_idx" ON "CORE_Discounts" ("store_id","is_active");

CREATE TABLE IF NOT EXISTS "CORE_Vouchers" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "code" varchar(80) NOT NULL, "discount_type" varchar(24) NOT NULL, "value" numeric(18,2) NOT NULL,
  "usage_limit" numeric(12,0), "usage_count" numeric(12,0) NOT NULL DEFAULT 0, "starts_at" timestamptz, "ends_at" timestamptz,
  "is_active" boolean NOT NULL DEFAULT true, "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "CORE_Vouchers_store_code_uq" UNIQUE ("store_id","code")
);
CREATE INDEX IF NOT EXISTS "CORE_Vouchers_store_active_idx" ON "CORE_Vouchers" ("store_id","is_active");

CREATE TABLE IF NOT EXISTS "CORE_VoucherUsages" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "voucher_id" uuid NOT NULL REFERENCES "CORE_Vouchers"("id") ON DELETE RESTRICT,
  "customer_id" uuid REFERENCES "CORE_Customers"("id") ON DELETE SET NULL, "order_id" uuid NOT NULL REFERENCES "CORE_Orders"("id") ON DELETE RESTRICT,
  "discount_amount" numeric(18,2) NOT NULL, "created_at" timestamptz NOT NULL DEFAULT now(), CONSTRAINT "CORE_VoucherUsages_order_uq" UNIQUE ("order_id")
);
CREATE INDEX IF NOT EXISTS "CORE_VoucherUsages_store_voucher_idx" ON "CORE_VoucherUsages" ("store_id","voucher_id");

CREATE TABLE IF NOT EXISTS "CORE_DigitalProductFiles" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "product_id" uuid NOT NULL REFERENCES "CORE_Products"("id") ON DELETE CASCADE, "storage_key" text NOT NULL, "file_name" varchar(255) NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "CORE_DigitalProductFiles_store_product_idx" ON "CORE_DigitalProductFiles" ("store_id","product_id");

CREATE TABLE IF NOT EXISTS "CORE_DigitalProductLicenses" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "product_id" uuid NOT NULL REFERENCES "CORE_Products"("id") ON DELETE CASCADE,
  "customer_id" uuid NOT NULL REFERENCES "CORE_Customers"("id") ON DELETE CASCADE,
  "order_id" uuid NOT NULL REFERENCES "CORE_Orders"("id") ON DELETE RESTRICT, "license_key_hash" varchar(128),
  "status" varchar(24) NOT NULL DEFAULT 'active', "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "CORE_DigitalProductLicenses_store_customer_idx" ON "CORE_DigitalProductLicenses" ("store_id","customer_id");

CREATE TABLE IF NOT EXISTS "CORE_DigitalProductDownloads" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "license_id" uuid NOT NULL REFERENCES "CORE_DigitalProductLicenses"("id") ON DELETE CASCADE,
  "file_id" uuid NOT NULL REFERENCES "CORE_DigitalProductFiles"("id") ON DELETE CASCADE, "downloaded_at" timestamptz NOT NULL DEFAULT now(),
  "ip_address" varchar(64)
);
CREATE INDEX IF NOT EXISTS "CORE_DigitalProductDownloads_license_date_idx" ON "CORE_DigitalProductDownloads" ("license_id","downloaded_at");

CREATE TABLE IF NOT EXISTS "CORE_Reviews" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "product_id" uuid NOT NULL REFERENCES "CORE_Products"("id") ON DELETE CASCADE,
  "customer_id" uuid NOT NULL REFERENCES "CORE_Customers"("id") ON DELETE CASCADE, "rating" varchar(2) NOT NULL,
  "title" varchar(160), "body" text, "status" varchar(24) NOT NULL DEFAULT 'pending',
  "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "CORE_Reviews_rating_chk" CHECK ("rating" ~ '^[1-5]$')
);
CREATE INDEX IF NOT EXISTS "CORE_Reviews_store_product_status_idx" ON "CORE_Reviews" ("store_id","product_id","status");

CREATE TABLE IF NOT EXISTS "CORE_Notifications" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "store_id" uuid REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "user_id" uuid REFERENCES "CORE_Users"("id") ON DELETE CASCADE, "channel" varchar(24) NOT NULL,
  "template_code" varchar(100) NOT NULL, "payload" jsonb NOT NULL DEFAULT '{}'::jsonb, "status" varchar(24) NOT NULL DEFAULT 'queued',
  "sent_at" timestamptz, "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "CORE_Notifications_user_status_idx" ON "CORE_Notifications" ("user_id","status");

CREATE TABLE IF NOT EXISTS "CORE_AuditLogs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "store_id" uuid REFERENCES "CORE_Stores"("id") ON DELETE SET NULL,
  "actor_user_id" uuid REFERENCES "CORE_Users"("id") ON DELETE SET NULL, "action" varchar(120) NOT NULL,
  "entity_type" varchar(120) NOT NULL, "entity_id" uuid, "metadata" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "ip_address" varchar(64), "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "CORE_AuditLogs_store_date_idx" ON "CORE_AuditLogs" ("store_id","created_at");
CREATE INDEX IF NOT EXISTS "CORE_AuditLogs_entity_idx" ON "CORE_AuditLogs" ("entity_type","entity_id");

CREATE TABLE IF NOT EXISTS "CORE_StoreReports" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "store_id" uuid NOT NULL REFERENCES "CORE_Stores"("id") ON DELETE CASCADE,
  "report_type" varchar(80) NOT NULL, "period_start" timestamptz NOT NULL, "period_end" timestamptz NOT NULL,
  "data" jsonb NOT NULL DEFAULT '{}'::jsonb, "generated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "CORE_StoreReports_store_type_period_idx" ON "CORE_StoreReports" ("store_id","report_type","period_start");
