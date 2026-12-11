import { config } from "dotenv";
config({ path: ".env.local" });
import { randomBytes, scrypt as scryptCallback } from "node:crypto";
import { promisify } from "node:util";
import { eq } from "drizzle-orm";
import { db } from "../client";
import {
  brands, categories, inventories, paymentMethods, permissions, productVariants, products,
  rolePermissions, roles, shippingCouriers, shippingServices, stores, userRoles, users,
} from "../schema";

const scrypt = promisify(scryptCallback);
const permissionDefinitions = [
  ["store.read", "Read store", "store"], ["store.update", "Update store", "store"],
  ["users.manage", "Manage users", "users"], ["roles.manage", "Manage roles", "access"],
  ["products.read", "Read products", "catalog"], ["products.manage", "Manage products", "catalog"],
  ["orders.read", "Read orders", "orders"], ["orders.manage", "Manage orders", "orders"],
  ["payments.manage", "Manage payments", "payments"], ["inventory.manage", "Manage inventory", "inventory"],
  ["cms.manage", "Manage CMS", "cms"], ["reports.read", "Read reports", "reports"],
];

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derived = (await scrypt(password, salt, 64)) as Buffer;
  return "scrypt$" + salt + "$" + derived.toString("hex");
}

async function main() {
  const storeValues = await db.insert(stores).values({
    name: "Costa Demo Store", slug: "costa-demo", defaultCurrency: "IDR", timezone: "Asia/Jakarta",
  }).onConflictDoNothing().returning({ id: stores.id });
  const [store] = await db.select().from(stores).where(eq(stores.slug, "costa-demo")).limit(1);
  if (!store) throw new Error("Unable to create or load default store.");

  const roleRows = await db.insert(roles).values([
    { storeId: store.id, code: "store_admin", name: "Store Administrator", isSystem: true },
    { storeId: store.id, code: "store_staff", name: "Store Staff", isSystem: true },
    { storeId: store.id, code: "customer", name: "Customer", isSystem: true },
  ]).onConflictDoNothing().returning({ id: roles.id, code: roles.code });
  const existingRoles = await db.select().from(roles).where(eq(roles.storeId, store.id));
  const roleMap = new Map(existingRoles.map((r) => [r.code, r.id]));

  await db.insert(permissions).values(permissionDefinitions.map(([code, name, module]) => ({
    code, name, module,
  }))).onConflictDoNothing();
  const permissionRows = await db.select().from(permissions);
  const adminRoleId = roleMap.get("store_admin");
  if (adminRoleId) {
    await db.insert(rolePermissions).values(permissionRows.map((p) => ({
      roleId: adminRoleId, permissionId: p.id,
    }))).onConflictDoNothing();
  }

  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (adminEmail && adminPassword) {
    if (adminPassword.length < 12) throw new Error("SEED_ADMIN_PASSWORD must contain at least 12 characters.");
    const passwordHash = await hashPassword(adminPassword);
    await db.insert(users).values({ email: adminEmail, fullName: "Store Administrator", passwordHash })
      .onConflictDoNothing();
    const [admin] = await db.select().from(users).where(eq(users.email, adminEmail)).limit(1);
    if (admin && adminRoleId) {
      await db.insert(userRoles).values({ userId: admin.id, roleId: adminRoleId, storeId: store.id })
        .onConflictDoNothing();
    }
  } else {
    console.info("Admin account skipped. Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD to create one.");
  }

  await db.insert(categories).values([
    { storeId: store.id, name: "Electronics", slug: "electronics", isActive: true },
    { storeId: store.id, name: "Accessories", slug: "accessories", isActive: true },
  ]).onConflictDoNothing();

  await db.insert(brands).values({ storeId: store.id, name: "Costa Essentials", slug: "costa-essentials" })
    .onConflictDoNothing();
  const [brand] = await db.select().from(brands).where(eq(brands.slug, "costa-essentials")).limit(1);
  if (brand) {
    await db.insert(products).values({
      storeId: store.id, brandId: brand.id, name: "Demo Wireless Headphones",
      slug: "demo-wireless-headphones", productType: "physical", status: "active", isFeatured: true,
    }).onConflictDoNothing();
    const [product] = await db.select().from(products).where(eq(products.slug, "demo-wireless-headphones")).limit(1);
    if (product) {
      await db.insert(productVariants).values({
        storeId: store.id, productId: product.id, sku: "COSTA-DEMO-HEADPHONE",
        name: "Default", price: "399000.00", currencyCode: "IDR", isDefault: true,
      }).onConflictDoNothing();
      const [variant] = await db.select().from(productVariants).where(eq(productVariants.sku, "COSTA-DEMO-HEADPHONE")).limit(1);
      if (variant) {
        await db.insert(inventories).values({
          storeId: store.id, variantId: variant.id, locationCode: "default",
          quantityOnHand: "25", quantityReserved: "0",
        }).onConflictDoNothing();
      }
    }
  }

  await db.insert(paymentMethods).values({
    storeId: store.id, code: "manual-bank-transfer", name: "Manual Bank Transfer",
    methodType: "manual_transfer", instructions: "Configure bank account details in store settings.",
  }).onConflictDoNothing();

  await db.insert(shippingCouriers).values({
    storeId: store.id, code: "manual", name: "Manual Shipping", integrationType: "manual",
  }).onConflictDoNothing();
  const [courier] = await db.select().from(shippingCouriers).where(eq(shippingCouriers.code, "manual")).limit(1);
  if (courier) {
    await db.insert(shippingServices).values({
      courierId: courier.id, code: "regular", name: "Regular Delivery", estimatedDays: "2-5 days",
    }).onConflictDoNothing();
  }

  console.info("Costa Ecommerce seed completed for store:", store.slug);
}

main().catch((error: unknown) => {
  console.error("Seed failed:", error);
  process.exitCode = 1;
});
