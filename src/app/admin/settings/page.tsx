import { and, eq } from "drizzle-orm";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import { db } from "@/db/client";
import { stores, storeSettings } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";
import SettingsForm from "./settings-form";

type Preferences = {
  siteName?: string; logoUrl?: string; primaryColor?: string; sidebarColor?: string; accentColor?: string;
  menuItems?: { id: string; label: string; href: string; icon?: string }[];
};

async function getStoreId() {
  const { userId } = await auth();
  if (userId) return (await requireStorePermission("store.read")).store.id;
  if (!(await getDemoAdminSession())) redirect("/admin-login");
  const [store] = await db.select({ id: stores.id }).from(stores)
    .where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  if (!store) throw new Error("Store not found.");
  return store.id;
}

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const storeId = await getStoreId();
  const [record] = await db.select({ settingValue: storeSettings.settingValue }).from(storeSettings)
    .where(and(eq(storeSettings.storeId, storeId), eq(storeSettings.settingKey, "admin_preferences"))).limit(1);
  const saved = (record?.settingValue ?? {}) as Preferences;
  const settings = {
    siteName: saved.siteName || "Costa Commerce",
    logoUrl: saved.logoUrl || "",
    primaryColor: saved.primaryColor || "#171717",
    sidebarColor: saved.sidebarColor || "#ffffff",
    accentColor: saved.accentColor || "#f5f5f4",
    menuItems: saved.menuItems || [
      { id: "overview", icon: "LayoutDashboard", label: "Overview", href: "/admin" },
      { id: "products", icon: "Package", label: "Products", href: "/admin/products" },
      { id: "categories", icon: "Tags", label: "Categories", href: "/admin/categories" },
      { id: "orders", icon: "ShoppingCart", label: "Orders", href: "/admin/orders" },
      { id: "customers", icon: "Users", label: "Customers", href: "/admin/customers" },
      { id: "payments", icon: "CreditCard", label: "Payments", href: "/admin/payments" },
      { id: "analytics", icon: "ChartNoAxesCombined", label: "Analytics", href: "/admin/analytics" },
      { id: "settings", icon: "Settings", label: "Settings", href: "/admin/settings" },
    ],
  };
  const params = await searchParams;

  return (
    <div className="space-y-5">
      <div><h1 className="text-xl font-semibold tracking-tight text-foreground">Settings</h1><p className="mt-1 text-xs text-muted-foreground">Kelola branding website dan tampilan dashboard admin.</p></div>
      {params.saved && <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">Settings berhasil disimpan.</p>}
      {params.error && <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">Data tidak valid. Periksa kembali isian settings.</p>}
      <SettingsForm settings={settings} />
    </div>
  );
}
