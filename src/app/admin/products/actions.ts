"use server";

import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";

import { db } from "@/db/client";
import {
  categories,
  inventories,
  productCategories,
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
  compareAtPrice: z.string().optional(),
  stock: z.coerce.number().int().min(0).max(999999999),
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
  return value.toLowerCase().normalize("NFKD").replace(/[\\u0300-\\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export async function createProduct(formData: FormData) {
  const store = await getAuthorizedStore();
  const parsed = productSchema.safeParse({
    name: formData.get("name"),
    sku: formData.get("sku"),
    price: formData.get("price"),
    compareAtPrice: formData.get("compareAtPrice"),
    stock: formData.get("stock"),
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
  const compareAtPrice = data.compareAtPrice?.trim()
    ? Number(data.compareAtPrice)
    : null;

  if (compareAtPrice !== null && (!Number.isFinite(compareAtPrice) || compareAtPrice <= data.price)) {
    redirect("/admin/products/new?error=compare");
  }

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
        status: data.status,
      }).returning({ id: products.id });

      const [variant] = await tx.insert(productVariants).values({
        storeId: store.id,
        productId: product.id,
        sku: data.sku,
        name: "Default",
        price: data.price.toFixed(2),
        compareAtPrice: compareAtPrice?.toFixed(2) ?? null,
        currencyCode: "IDR",
        isDefault: true,
        isActive: data.status !== "archived",
      }).returning({ id: productVariants.id });

      await tx.insert(inventories).values({
        storeId: store.id,
        variantId: variant.id,
        locationCode: "default",
        quantityOnHand: data.stock.toFixed(3),
        quantityReserved: "0",
      });

      if (data.categoryId) {
        await tx.insert(productCategories).values({
          productId: product.id,
          categoryId: data.categoryId,
        });
      }

      return product.id;
    });

    redirect(`/admin/products?created=${productId}`);
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error) throw error;
    if (error && typeof error === "object" && "code" in error && error.code === "23505") {
      redirect("/admin/products/new?error=duplicate");
    }
    throw error;
  }
}
