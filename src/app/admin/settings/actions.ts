"use server";

import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { db } from "@/db/client";
import { stores, storeSettings } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";

const schema = z.object({
  siteName: z.string().trim().min(2).max(100),
  logoUrl: z.union([z.string().url().max(1000), z.literal("")]),
  primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  sidebarColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  menuOverview: z.string().trim().min(1).max(40),
  menuProducts: z.string().trim().min(1).max(40),
  menuCategories: z.string().trim().min(1).max(40),
  menuOrders: z.string().trim().min(1).max(40),
  menuCustomers: z.string().trim().min(1).max(40),
  menuPayments: z.string().trim().min(1).max(40),
  menuAnalytics: z.string().trim().min(1).max(40),
  menuSettings: z.string().trim().min(1).max(40),
});

async function getSettingsStore() {
  const { userId } = await auth();
  if (userId) return (await requireStorePermission("store.read")).store;
  if (!(await getDemoAdminSession())) redirect("/admin-login");
  const [store] = await db.select({ id: stores.id }).from(stores)
    .where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  if (!store) throw new Error("Store not found.");
  return store;
}

export async function saveAdminSettings(formData: FormData) {
  const store = await getSettingsStore();
  const parsed = schema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) redirect("/admin/settings?error=validation");

  const data = parsed.data;
  const value = {
    siteName: data.siteName,
    logoUrl: data.logoUrl,
    primaryColor: data.primaryColor,
    sidebarColor: data.sidebarColor,
    accentColor: data.accentColor,
    menuLabels: {
      overview: data.menuOverview,
      products: data.menuProducts,
      categories: data.menuCategories,
      orders: data.menuOrders,
      customers: data.menuCustomers,
      payments: data.menuPayments,
      analytics: data.menuAnalytics,
      settings: data.menuSettings,
    },
  };

  await db.insert(storeSettings).values({
    storeId: store.id,
    settingKey: "admin_preferences",
    settingValue: value,
    isPublic: true,
  }).onConflictDoUpdate({
    target: [storeSettings.storeId, storeSettings.settingKey],
    set: { settingValue: value, isPublic: true, updatedAt: new Date() },
  });

  revalidatePath("/admin", "layout");
  revalidatePath("/", "layout");
  redirect("/admin/settings?saved=1");
}
