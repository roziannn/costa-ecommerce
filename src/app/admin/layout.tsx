import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";

import { db } from "@/db/client";
import { stores, storeSettings } from "@/db/schema";
import { redirect } from "next/navigation";

import {
  AuthorizationError,
  requireStorePermission,
} from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";
import AdminShell from "@/components/admin/admin-shell";

export default async function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const { userId } = await auth();
  let isDemoSession = false;

  if (userId) {
    try {
      await requireStorePermission("store.read");
    } catch (error) {
      if (error instanceof AuthorizationError && error.statusCode === 403) redirect("/");
      throw error;
    }
  } else {
    const demoSession = await getDemoAdminSession();
    if (!demoSession) redirect("/admin-login");
    isDemoSession = true;
  }

  const storeId = userId
    ? (await requireStorePermission("store.read")).store.id
    : (await db.select({ id: stores.id }).from(stores).where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1))[0]?.id;
  const [preference] = storeId ? await db.select({ settingValue: storeSettings.settingValue }).from(storeSettings)
    .where(and(eq(storeSettings.storeId, storeId), eq(storeSettings.settingKey, "admin_preferences"))).limit(1) : [];
  const saved = (preference?.settingValue ?? {}) as {
    siteName?: string; logoUrl?: string; primaryColor?: string; sidebarColor?: string; accentColor?: string; menuItems?: { id: string; label: string; href: string }[];
  };
  const settings = {
    siteName: saved.siteName || "Costa Commerce",
    logoUrl: saved.logoUrl || "",
    primaryColor: saved.primaryColor || "#171717",
    sidebarColor: saved.sidebarColor || "#ffffff",
    accentColor: saved.accentColor || "#f5f5f4",
    menuItems: saved.menuItems || [
      { id: "overview", label: "Overview", href: "/admin" },
      { id: "products", label: "Products", href: "/admin/products" },
      { id: "categories", label: "Categories", href: "/admin/categories" },
      { id: "orders", label: "Orders", href: "/admin/orders" },
      { id: "customers", label: "Customers", href: "/admin/customers" },
      { id: "payments", label: "Payments", href: "/admin/payments" },
      { id: "analytics", label: "Analytics", href: "/admin/analytics" },
      { id: "settings", label: "Settings", href: "/admin/settings" },
    ],
  };
  return <AdminShell isDemoSession={isDemoSession} settings={settings}>{children}</AdminShell>;
}
