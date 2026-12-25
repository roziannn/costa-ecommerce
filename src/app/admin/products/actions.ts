"use server";

import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";

import { db } from "@/db/client";
import {
  categories,
  inventories,
  inventoryMovements,
  productCategories,
  productDiscounts,
  productImages,
  productVariants,
  products,
  stores,
} from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";

const variantsSchema = z.array(z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1).max(160),
  sku: z.string().trim().min(2).max(100),
  price: z.coerce.number().positive().max(999999999999999),
  stock: z.coerce.number().int().min(0).max(999999999),
  isDefault: z.boolean(),
})).min(1).max(100);

function readVariants(formData: FormData) {
  const raw = String(formData.get("variantsJson") ?? "");
  if (!raw) return null;
  let value: unknown;
  try { value = JSON.parse(raw); } catch { return null; }
  const parsed = variantsSchema.safeParse(value);
  if (!parsed.success) return null;
  const variants = parsed.data;
  const skus = variants.map((item) => item.sku.toLowerCase());
  if (new Set(skus).size !== skus.length || variants.filter((item) => item.isDefault).length !== 1) return null;
  return variants;
}

const productSchema = z.object({
  name: z.string().trim().min(2).max(220),
  sku: z.string().trim().min(2).max(100),
  price: z.coerce.number().positive().max(999999999999999),
  discountEnabled: z.string().optional(),
  discountPercent: z.string().optional(),
  stock: z.coerce.number().int().min(0).max(999999999),
  weightGram: z.coerce.number().int().min(1).max(50000),
  categoryId: z.string().uuid().optional().or(z.literal("")),
  description: z.string().max(10000).optional(),
  status: z.enum(["draft", "active", "archived"]),
});

async function getAuthorizedStore() {
  const { userId } = await auth();
  if (userId) return (await requireStorePermission("products.manage")).store;
  const demoSession = await getDemoAdminSession();
  if (!demoSession) redirect("/admin-login");
  const [store] = await db.select({ id: stores.id, name: stores.name, slug: stores.slug }).from(stores)
    .where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  if (!store) throw new Error("Store not found or inactive.");
  return store;
}

function slugify(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export async function createProduct(formData: FormData): Promise<{ productId?: string; variantIds?: string[]; error?: string }> {
  const store = await getAuthorizedStore();
  const parsed = productSchema.safeParse({
    name: formData.get("name"), sku: formData.get("sku"), price: formData.get("price"),
    discountEnabled: formData.get("discountEnabled") ?? "", discountPercent: formData.get("discountPercent") ?? "",
    stock: formData.get("stock"), weightGram: formData.get("weightGram"), categoryId: formData.get("categoryId"),
    description: formData.get("description"), status: formData.get("status"),
  });
  if (!parsed.success) return { error: `validation:${String(parsed.error.issues[0]?.path[0] ?? "unknown")}` };
  const data = parsed.data;
  const variantRows = readVariants(formData);
  if (!variantRows) return { error: "variants" };
  const slug = `${slugify(data.name)}-${crypto.randomUUID().slice(0, 8)}`;
  const discountEnabled = data.discountEnabled === "on";
  const discountPercent = data.discountPercent?.trim() ? Number(data.discountPercent) : 0;
  if (discountEnabled && (!Number.isFinite(discountPercent) || discountPercent < 1 || discountPercent > 99)) return { error: "discount" };
  if (data.categoryId) {
    const [category] = await db.select({ id: categories.id }).from(categories)
      .where(and(eq(categories.id, data.categoryId), eq(categories.storeId, store.id))).limit(1);
    if (!category) return { error: "category" };
  }
  try {
    return await db.transaction(async (tx) => {
      const [product] = await tx.insert(products).values({
        storeId: store.id, name: data.name, slug, productType: "physical",
        description: data.description?.trim() || null, weightGram: String(data.weightGram), status: data.status,
      }).returning({ id: products.id });
      const variantIds: string[] = [];
      for (const [index, item] of variantRows.entries()) {
        const [variant] = await tx.insert(productVariants).values({
          storeId: store.id, productId: product.id, sku: item.sku, name: item.name,
          price: item.price.toFixed(2), compareAtPrice: null, currencyCode: "IDR",
          isDefault: item.isDefault, isActive: data.status !== "archived", createdAt: new Date(Date.now() + index),
        }).returning({ id: productVariants.id });
        variantIds.push(variant.id);
        const [inventory] = await tx.insert(inventories).values({
          storeId: store.id, variantId: variant.id, locationCode: "default",
          quantityOnHand: item.stock.toFixed(3), quantityReserved: "0",
        }).returning({ id: inventories.id });
        if (item.stock > 0) await tx.insert(inventoryMovements).values({
          storeId: store.id, inventoryId: inventory.id, movementType: "initial_stock",
          quantityDelta: item.stock.toFixed(3), referenceType: "product", referenceId: product.id,
          note: "Initial stock when product was created.",
        });
      }
      if (discountEnabled) await tx.insert(productDiscounts).values({
        storeId: store.id, productId: product.id, discountPercent: discountPercent.toFixed(2), isActive: true,
      });
      if (data.categoryId) await tx.insert(productCategories).values({ productId: product.id, categoryId: data.categoryId });
      return { productId: product.id, variantIds };
    });
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error) throw error;
    if (error && typeof error === "object" && "code" in error && error.code === "23505") return { error: "duplicate" };
    throw error;
  }
}

export async function updateProduct(formData: FormData) {
  const store = await getAuthorizedStore();
  const productId = String(formData.get("productId") ?? "");
  const editUrl = `/admin/products/${productId}/edit`;
  const parsed = productSchema.safeParse({
    name: formData.get("name"), sku: formData.get("sku"), price: formData.get("price"),
    discountEnabled: formData.get("discountEnabled") ?? "", discountPercent: formData.get("discountPercent") ?? "",
    stock: formData.get("stock"), weightGram: formData.get("weightGram"), categoryId: formData.get("categoryId"),
    description: formData.get("description"), status: formData.get("status"),
  });
  if (!z.string().uuid().safeParse(productId).success || !parsed.success) redirect(`${editUrl}?error=validation`);
  const data = parsed.data;
  const variantRows = readVariants(formData);
  if (!variantRows) redirect(`${editUrl}?error=variants`);
  const discountEnabled = data.discountEnabled === "on";
  const discountPercent = data.discountPercent?.trim() ? Number(data.discountPercent) : 0;
  if (discountEnabled && (!Number.isFinite(discountPercent) || discountPercent < 1 || discountPercent > 99)) redirect(`${editUrl}?error=discount`);
  if (data.categoryId) {
    const [category] = await db.select({ id: categories.id }).from(categories)
      .where(and(eq(categories.id, data.categoryId), eq(categories.storeId, store.id))).limit(1);
    if (!category) redirect(`${editUrl}?error=category`);
  }
  const [existing] = await db.select({ id: products.id }).from(products)
    .where(and(eq(products.id, productId), eq(products.storeId, store.id))).limit(1);
  if (!existing) redirect("/admin/products?error=notfound");

  let savedStatus = data.status;
  let downgradedToDraft = false;
  if (data.status === "active") {
    for (const item of variantRows) {
      if (!item.id) {
        downgradedToDraft = true;
        break;
      }
      const [image] = await db.select({ id: productImages.id }).from(productImages)
        .where(and(
          eq(productImages.productId, productId),
          eq(productImages.variantId, item.id),
          eq(productImages.storeId, store.id),
        )).limit(1);
      if (!image) {
        downgradedToDraft = true;
        break;
      }
    }
    if (downgradedToDraft) savedStatus = "draft";
  }

  const savedVariantIds: string[] = [];
  try {
    await db.transaction(async (tx) => {
      await tx.update(products).set({
        name: data.name, slug: `${slugify(data.name)}-${productId.slice(0, 8)}`,
        description: data.description?.trim() || null, weightGram: String(data.weightGram),
        status: savedStatus, updatedAt: new Date(),
      }).where(and(eq(products.id, productId), eq(products.storeId, store.id)));
      const existingVariants = await tx.select({ id: productVariants.id }).from(productVariants)
        .where(and(eq(productVariants.productId, productId), eq(productVariants.storeId, store.id)));
      const submittedIds = new Set(variantRows.flatMap((item) => item.id ? [item.id] : []));
      for (const existingVariant of existingVariants) if (!submittedIds.has(existingVariant.id)) {
        await tx.update(productVariants).set({ isActive: false, updatedAt: new Date() })
          .where(and(eq(productVariants.id, existingVariant.id), eq(productVariants.storeId, store.id)));
      }
      for (const [index, item] of variantRows.entries()) {
        let variantId = item.id;
        if (variantId) {
          const [owned] = await tx.select({ id: productVariants.id }).from(productVariants)
            .where(and(eq(productVariants.id, variantId), eq(productVariants.productId, productId), eq(productVariants.storeId, store.id))).limit(1);
          if (!owned) throw new Error("Variasi produk tidak valid.");
          await tx.update(productVariants).set({
            sku: item.sku, name: item.name, price: item.price.toFixed(2),
            isDefault: item.isDefault, isActive: savedStatus !== "archived", updatedAt: new Date(),
          }).where(and(eq(productVariants.id, variantId), eq(productVariants.productId, productId), eq(productVariants.storeId, store.id)));
        } else {
          const [created] = await tx.insert(productVariants).values({
            storeId: store.id, productId, sku: item.sku, name: item.name,
            price: item.price.toFixed(2), compareAtPrice: null, currencyCode: "IDR",
            isDefault: item.isDefault, isActive: savedStatus !== "archived", createdAt: new Date(Date.now() + index),
          }).returning({ id: productVariants.id });
          variantId = created.id;
        }
        savedVariantIds.push(variantId);
        const [currentInventory] = await tx.select({
          id: inventories.id, quantityOnHand: inventories.quantityOnHand, quantityReserved: inventories.quantityReserved,
        }).from(inventories).where(and(
          eq(inventories.storeId, store.id), eq(inventories.variantId, variantId), eq(inventories.locationCode, "default"),
        )).limit(1);
        if (currentInventory) {
          const nextOnHand = Math.max(item.stock, Number(currentInventory.quantityReserved));
          const delta = nextOnHand - Number(currentInventory.quantityOnHand);
          await tx.update(inventories).set({ quantityOnHand: nextOnHand.toFixed(3), updatedAt: new Date() }).where(eq(inventories.id, currentInventory.id));
          if (delta !== 0) await tx.insert(inventoryMovements).values({
            storeId: store.id, inventoryId: currentInventory.id, movementType: "adjustment",
            quantityDelta: delta.toFixed(3), referenceType: "product", referenceId: productId,
            note: "Stock adjusted from product editor.",
          });
        } else {
          const [createdInventory] = await tx.insert(inventories).values({
            storeId: store.id, variantId, locationCode: "default",
            quantityOnHand: item.stock.toFixed(3), quantityReserved: "0",
          }).returning({ id: inventories.id });
          if (item.stock > 0) await tx.insert(inventoryMovements).values({
            storeId: store.id, inventoryId: createdInventory.id, movementType: "initial_stock",
            quantityDelta: item.stock.toFixed(3), referenceType: "product", referenceId: productId,
            note: "Initial stock set from product editor.",
          });
        }
      }
      const [savedDiscount] = await tx.update(productDiscounts).set({
        discountPercent: discountEnabled ? discountPercent.toFixed(2) : undefined,
        isActive: discountEnabled, updatedAt: new Date(),
      }).where(and(eq(productDiscounts.productId, productId), eq(productDiscounts.storeId, store.id)))
        .returning({ id: productDiscounts.id });
      if (!savedDiscount && discountEnabled) await tx.insert(productDiscounts).values({
        storeId: store.id, productId, discountPercent: discountPercent.toFixed(2), isActive: true,
      });
      await tx.delete(productCategories).where(eq(productCategories.productId, productId));
      if (data.categoryId) await tx.insert(productCategories).values({ productId, categoryId: data.categoryId });
    });
    return { productId, variantIds: savedVariantIds, requestedStatus: data.status, drafted: downgradedToDraft };
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error) throw error;
    if (error && typeof error === "object" && "code" in error && error.code === "23505") redirect(`${editUrl}?error=duplicate`);
    throw error;
  }
}


export async function updateProductForm(formData: FormData): Promise<void> {
  const result = await updateProduct(formData);
  redirect(`/admin/products/${result.productId}/edit?updated=1${result.drafted ? "&drafted=1" : ""}`);
}


export async function finalizeProductStatus(productId: string, requestedStatus: "draft" | "active" | "archived") {
  const store = await getAuthorizedStore();
  if (!z.string().uuid().safeParse(productId).success) return { ok: false, drafted: true };
  const [product] = await db.select({ id: products.id }).from(products)
    .where(and(eq(products.id, productId), eq(products.storeId, store.id))).limit(1);
  if (!product) return { ok: false, drafted: true };
  let finalStatus = requestedStatus;
  let drafted = false;
  if (requestedStatus === "active") {
    const variants = await db.select({ id: productVariants.id }).from(productVariants)
      .where(and(eq(productVariants.productId, productId), eq(productVariants.storeId, store.id), eq(productVariants.isActive, true)));
    for (const variant of variants) {
      const [image] = await db.select({ id: productImages.id }).from(productImages)
        .where(and(eq(productImages.productId, productId), eq(productImages.variantId, variant.id), eq(productImages.storeId, store.id))).limit(1);
      if (!image) { finalStatus = "draft"; drafted = true; break; }
    }
  }
  await db.update(products).set({ status: finalStatus, updatedAt: new Date() })
    .where(and(eq(products.id, productId), eq(products.storeId, store.id)));
  return { ok: true, drafted };
}
