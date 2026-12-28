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
import { uploadTigrisObject } from "@/lib/storage/tigris";

const menuIconValues = ["LayoutDashboard", "House", "Package", "Tags", "ShoppingCart", "Users", "CreditCard", "ChartNoAxesCombined", "Settings", "Database", "Truck", "Warehouse", "FileText", "TicketPercent", "Store", "Megaphone", "Image", "Mail", "CalendarDays", "ClipboardList", "ChartPie"] as const;

const schema = z.object({
  siteName: z.string().trim().min(2).max(100),
  logoUrl: z.union([z.string().url().max(1000), z.literal("")]),
  logoFile: z.instanceof(File).optional(),
  darkLogoUrl: z.union([z.string().url().max(1000), z.literal("")]),
  darkLogoFile: z.instanceof(File).optional(),
  primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  sidebarColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  menuItems: z.string().max(12000),
  whatsappNumber: z.string().trim().max(30).regex(/^[0-9]*$/, "WhatsApp must contain digits only").optional().default(""),
  instagramUrl: z.string().trim().max(500).optional().default(""),
  tiktokUrl: z.string().trim().max(500).optional().default(""),
  facebookUrl: z.string().trim().max(500).optional().default(""),
  youtubeUrl: z.string().trim().max(500).optional().default(""),
  contactEmail: z.string().trim().max(255).optional().default(""),
});

async function getSettingsStore() {
  const { userId } = await auth();
  if (userId) return (await requireStorePermission("store.update")).store;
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
  const uploadBrandLogo = async (file: File | undefined, currentUrl: string, variant: "light" | "dark") => {
    if (!file || file.size === 0) return currentUrl;
    const allowedTypes: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/avif": "avif" };
    const extension = allowedTypes[file.type];
    if (!extension || file.size > 5 * 1024 * 1024) redirect("/admin/settings?error=logo");
    const key = `branding/${store.id}/logo-${variant}-${crypto.randomUUID()}.${extension}`;
    return uploadTigrisObject(key, file.type, new Uint8Array(await file.arrayBuffer()));
  };
  const logoUrl = await uploadBrandLogo(data.logoFile, data.logoUrl, "light");
  const darkLogoUrl = await uploadBrandLogo(data.darkLogoFile, data.darkLogoUrl, "dark");
  let menuItems: { id: string; label: string; href: string; icon: typeof menuIconValues[number] }[];
  try {
    const decoded: unknown = JSON.parse(data.menuItems);
    const menuSchema = z.array(z.object({ id: z.string().min(1).max(80), icon: z.enum(menuIconValues).default("LayoutDashboard"), label: z.string().trim().min(1).max(40), href: z.string().min(1).max(200).refine((path) => path.startsWith("/") && !path.startsWith("//") && !path.includes(" "), "Path must be a local Next.js route") })).max(50);
    const menuResult = menuSchema.safeParse(decoded);
    if (!menuResult.success) redirect("/admin/settings?error=menu");
    menuItems = menuResult.data;
  } catch {
    redirect("/admin/settings?error=menu");
  }
  const value = {
    siteName: data.siteName,
    logoUrl,
    darkLogoUrl,
    primaryColor: data.primaryColor,
    sidebarColor: data.sidebarColor,
    accentColor: data.accentColor,
    menuItems,
    whatsappNumber: data.whatsappNumber,
    instagramUrl: data.instagramUrl,
    tiktokUrl: data.tiktokUrl,
    facebookUrl: data.facebookUrl,
    youtubeUrl: data.youtubeUrl,
    contactEmail: data.contactEmail,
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
  revalidatePath("/products", "page");
  revalidatePath("/promo", "page");
  revalidatePath("/categories", "page");
  revalidatePath("/about", "page");
  revalidatePath("/articles", "page");
  redirect("/admin/settings?saved=1");
}
