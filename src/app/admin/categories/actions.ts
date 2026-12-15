"use server";

import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";

import { db } from "@/db/client";
import { categories, stores } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";

async function getCategoryStore() {
  const { userId } = await auth();
  if (userId) return (await requireStorePermission("products.manage")).store;
  if (!(await getDemoAdminSession())) redirect("/admin-login");
  const [store] = await db.select({ id: stores.id }).from(stores)
    .where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  if (!store) throw new Error("Store not found.");
  return store;
}

function slugify(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export async function createCategory(formData: FormData) {
  const store = await getCategoryStore();
  const parsed = z.object({
    name: z.string().trim().min(2).max(140),
    description: z.string().max(2000).optional(),
    parentId: z.string().uuid().optional().or(z.literal("")),
  }).safeParse({
    name: formData.get("name"),
    description: formData.get("description"),
    parentId: formData.get("parentId") ?? "",
  });
  if (!parsed.success) redirect("/admin/categories?error=validation");

  const { name, description, parentId } = parsed.data;
  if (parentId) {
    const [parent] = await db.select({ id: categories.id }).from(categories)
      .where(and(eq(categories.id, parentId), eq(categories.storeId, store.id))).limit(1);
    if (!parent) redirect("/admin/categories?error=parent");
  }

  try {
    await db.insert(categories).values({
      storeId: store.id,
      name,
      slug: slugify(name) + "-" + crypto.randomUUID().slice(0, 6),
      description: description?.trim() || null,
      parentId: parentId || null,
      isActive: true,
    });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "23505") {
      redirect("/admin/categories?error=duplicate");
    }
    throw error;
  }
  redirect("/admin/categories?created=1");
}

export async function updateCategory(formData: FormData) {
  const store = await getCategoryStore();
  const id = String(formData.get("categoryId") ?? "");
  const parsed = z.object({
    name: z.string().trim().min(2).max(140),
    description: z.string().max(2000).optional(),
    parentId: z.string().uuid().optional().or(z.literal("")),
  }).safeParse({
    name: formData.get("name"),
    description: formData.get("description"),
    parentId: formData.get("parentId") ?? "",
  });
  if (!z.string().uuid().safeParse(id).success || !parsed.success) redirect("/admin/categories?error=validation");
  const { name, description, parentId } = parsed.data;
  if (parentId === id) redirect("/admin/categories?error=parent");
  if (parentId) {
    const [parent] = await db.select({ id: categories.id }).from(categories)
      .where(and(eq(categories.id, parentId), eq(categories.storeId, store.id))).limit(1);
    if (!parent) redirect("/admin/categories?error=parent");
  }
  await db.update(categories).set({
    name,
    description: description?.trim() || null,
    parentId: parentId || null,
    isActive: formData.get("isActive") === "on",
    updatedAt: new Date(),
  }).where(and(eq(categories.id, id), eq(categories.storeId, store.id)));
  redirect("/admin/categories?updated=1");
}
