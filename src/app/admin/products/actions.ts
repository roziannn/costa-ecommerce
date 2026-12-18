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
  productVariants,
  products,
  stores,
} from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";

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

  if (userId) {
    const context = await requireStorePermission("products.manage");
    return context.store;
  }

  const demoSession = await getDemoAdminSession();
  if (!demoSession) redirect("/admin-login");

  const [store] = await db
    .select({ id: stores.id, name: stores.name, slug: stores.slug })
    .from(stores)
    .where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active")))
    .limit(1);

  if (!store) throw new Error("Store not found or inactive.");
  return store;
}

function slugify(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export async function createProduct(formData: FormData) {
  const store = await getAuthorizedStore();
  const parsed = productSchema.safeParse({
    name: formData.get("name"),
    sku: formData.get("sku"),
    price: formData.get("price"),
    discountEnabled: formData.get("discountEnabled") ?? "",
    discountPercent: formData.get("discountPercent") ?? "",
    stock: formData.get("stock"),
    weightGram: formData.get("weightGram"),
    categoryId: formData.get("categoryId"),
    description: formData.get("description"),
    status: formData.get("status"),
  });

  if (!parsed.success) {
    redirect("/admin/products/new?error=validation");
  }

  const data = parsed.data;
  const slugBase = slugify(data.name);
  const slug = `${slugBase}-${crypto.randomUUID().slice(0, 8)}`;
  const discountEnabled = data.discountEnabled === "on";
  const discountPercent = data.discountPercent?.trim() ? Number(data.discountPercent) : 0;
  if (discountEnabled && (!Number.isFinite(discountPercent) || discountPercent < 1 || discountPercent > 99)) {
    redirect("/admin/products/new?error=discount");
  }
  const compareAtPrice = null;

  if (data.categoryId) {
    const [category] = await db.select({ id: categories.id }).from(categories)
      .where(and(eq(categories.id, data.categoryId), eq(categories.storeId, store.id))).limit(1);
    if (!category) redirect("/admin/products/new?error=category");
  }

  try {
    const productId = await db.transaction(async (tx) => {
      const [product] = await tx.insert(products).values({
        storeId: store.id,
        name: data.name,
        slug,
        productType: "physical",
        description: data.description?.trim() || null,
        weightGram: String(data.weightGram),
        status: data.status,
      }).returning({ id: products.id });

      const [variant] = await tx.insert(productVariants).values({
        storeId: store.id,
        productId: product.id,
        sku: data.sku,
        name: "Default",
        price: data.price.toFixed(2),
        compareAtPrice: compareAtPrice,
        currencyCode: "IDR",
        isDefault: true,
        isActive: data.status !== "archived",
      }).returning({ id: productVariants.id });

      if (discountEnabled) {
        await tx.insert(productDiscounts).values({
          storeId: store.id,
          productId: product.id,
          discountPercent: discountPercent.toFixed(2),
          isActive: true,
        });
      }

      const [inventory] = await tx.insert(inventories).values({
        storeId: store.id,
        variantId: variant.id,
        locationCode: "default",
        quantityOnHand: data.stock.toFixed(3),
        quantityReserved: "0",
      }).returning({ id: inventories.id });

      if (data.stock > 0) {
        await tx.insert(inventoryMovements).values({
          storeId: store.id,
          inventoryId: inventory.id,
          movementType: "initial_stock",
          quantityDelta: data.stock.toFixed(3),
          referenceType: "product",
          referenceId: product.id,
          note: "Initial stock when product was created.",
        });
      }

      if (data.categoryId) {
        await tx.insert(productCategories).values({
          productId: product.id,
          categoryId: data.categoryId,
        });
      }

      return product.id;
    });

    redirect(`/admin/products/${productId}/edit?created=1`);
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error) throw error;
    if (error && typeof error === "object" && "code" in error && error.code === "23505") {
      redirect("/admin/products/new?error=duplicate");
    }
    throw error;
  }
}


export async function updateProduct(formData: FormData) {
  const store = await getAuthorizedStore();
  const productId = String(formData.get("productId") ?? "");
  const parsed = productSchema.safeParse({
    name: formData.get("name"),
    sku: formData.get("sku"),
    price: formData.get("price"),
    discountEnabled: formData.get("discountEnabled") ?? "",
    discountPercent: formData.get("discountPercent") ?? "",
    stock: formData.get("stock"),
    weightGram: formData.get("weightGram"),
    categoryId: formData.get("categoryId"),
    description: formData.get("description"),
    status: formData.get("status"),
  });

  if (!z.string().uuid().safeParse(productId).success || !parsed.success) {
    redirect(`/admin/products/${productId}/edit?error=validation`);
  }

  const data = parsed.data;
  const discountEnabled = data.discountEnabled === "on";
  const discountPercent = data.discountPercent?.trim() ? Number(data.discountPercent) : 0;
  if (discountEnabled && (!Number.isFinite(discountPercent) || discountPercent < 1 || discountPercent > 99)) {
    redirect(`/admin/products/${productId}/edit?error=discount`);
  }
  const compareAtPrice = null;

  if (data.categoryId) {
    const [category] = await db.select({ id: categories.id }).from(categories)
      .where(and(eq(categories.id, data.categoryId), eq(categories.storeId, store.id))).limit(1);
    if (!category) redirect(`/admin/products/${productId}/edit?error=category`);
  }

  const [existing] = await db.select({ id: products.id }).from(products)
    .where(and(eq(products.id, productId), eq(products.storeId, store.id))).limit(1);
  if (!existing) redirect("/admin/products?error=notfound");

  try {
    await db.transaction(async (tx) => {
      await tx.update(products).set({
        name: data.name,
        slug: `${slugify(data.name)}-${productId.slice(0, 8)}`,
        description: data.description?.trim() || null,
        weightGram: String(data.weightGram),
        status: data.status,
        updatedAt: new Date(),
      }).where(and(eq(products.id, productId), eq(products.storeId, store.id)));

      const [variant] = await tx.select({ id: productVariants.id }).from(productVariants)
        .where(and(eq(productVariants.productId, productId), eq(productVariants.storeId, store.id), eq(productVariants.isDefault, true))).limit(1);

      if (variant) {
        await tx.update(productVariants).set({
          sku: data.sku,
          name: "Default",
          price: data.price.toFixed(2),
          compareAtPrice: compareAtPrice,
          isActive: data.status !== "archived",
          updatedAt: new Date(),
        }).where(eq(productVariants.id, variant.id));

        const [currentInventory] = await tx.select({
          id: inventories.id,
          quantityOnHand: inventories.quantityOnHand,
        }).from(inventories).where(and(
          eq(inventories.storeId, store.id),
          eq(inventories.variantId, variant.id),
          eq(inventories.locationCode, "default"),
        )).limit(1);

        if (currentInventory) {
          const delta = data.stock - Number(currentInventory.quantityOnHand);
          await tx.update(inventories).set({
            quantityOnHand: data.stock.toFixed(3),
            updatedAt: new Date(),
          }).where(eq(inventories.id, currentInventory.id));

          if (delta !== 0) {
            await tx.insert(inventoryMovements).values({
              storeId: store.id,
              inventoryId: currentInventory.id,
              movementType: "adjustment",
              quantityDelta: delta.toFixed(3),
              referenceType: "product",
              referenceId: productId,
              note: "Stock adjusted from product editor.",
            });
          }
        } else {
          const [newInventory] = await tx.insert(inventories).values({
            storeId: store.id,
            variantId: variant.id,
            locationCode: "default",
            quantityOnHand: data.stock.toFixed(3),
            quantityReserved: "0",
          }).returning({ id: inventories.id });

          if (data.stock > 0) {
            await tx.insert(inventoryMovements).values({
              storeId: store.id,
              inventoryId: newInventory.id,
              movementType: "initial_stock",
              quantityDelta: data.stock.toFixed(3),
              referenceType: "product",
              referenceId: productId,
              note: "Initial stock set from product editor.",
            });
          }
        }
      }

      const [savedDiscount] = await tx.update(productDiscounts).set({
        discountPercent: discountEnabled ? discountPercent.toFixed(2) : undefined,
        isActive: discountEnabled,
        updatedAt: new Date(),
      }).where(and(eq(productDiscounts.productId, productId), eq(productDiscounts.storeId, store.id)))
        .returning({ id: productDiscounts.id });

      if (!savedDiscount && discountEnabled) {
        await tx.insert(productDiscounts).values({
          storeId: store.id,
          productId,
          discountPercent: discountPercent.toFixed(2),
          isActive: true,
        });
      }

      await tx.delete(productCategories).where(eq(productCategories.productId, productId));
      if (data.categoryId) {
        await tx.insert(productCategories).values({ productId, categoryId: data.categoryId });
      }
    });
    redirect("/admin/products?updated=1");
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error) throw error;
    if (error && typeof error === "object" && "code" in error && error.code === "23505") {
      redirect(`/admin/products/${productId}/edit?error=duplicate`);
    }
    throw error;
  }
}
