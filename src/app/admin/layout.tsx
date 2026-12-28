import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";

import { db } from "@/db/client";
import { permissions, rolePermissions, roles, stores, storeSettings, userRoles } from "@/db/schema";
import {
  AuthorizationError,
  requireStorePermission,
} from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";
import { ensureCurrentUser } from "@/lib/auth/ensure-current-user";
import AdminShell from "@/components/admin/admin-shell";

export default async function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Prefer Costa's native admin session. A stale Clerk session must not
  // override a valid costa_admin_session and send the admin back to "/".
  const demoSession = await getDemoAdminSession();
  const { userId } = demoSession ? { userId: null } : await auth();
  let isDemoSession = Boolean(demoSession);

  if (!demoSession && userId) {
    try {
      await requireStorePermission("store.read");
    } catch (error) {
      if (error instanceof AuthorizationError && error.statusCode === 403) redirect("/");
      throw error;
    }
  } else if (!demoSession && !userId) {
    redirect("/admin-login");
  }

  const storeId = demoSession
    ? (await db.select({ id: stores.id }).from(stores)
        .where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1))[0]?.id
    : (await requireStorePermission("store.read")).store.id;
  const [preference] = storeId
    ? await db.select({ settingValue: storeSettings.settingValue }).from(storeSettings)
        .where(and(eq(storeSettings.storeId, storeId), eq(storeSettings.settingKey, "admin_preferences"))).limit(1)
    : [];
  const saved = (preference?.settingValue ?? {}) as {
    siteName?: string; logoUrl?: string; darkLogoUrl?: string; primaryColor?: string; sidebarColor?: string; accentColor?: string;
    menuItems?: { id: string; label: string; href: string; icon?: string }[];
  };
  const menuItems = saved.menuItems || [
    { id: "overview", icon: "LayoutDashboard", label: "Overview", href: "/admin" },
    { id: "products", icon: "Package", label: "Products", href: "/admin/products" },
    { id: "categories", icon: "Tags", label: "Categories", href: "/admin/categories" },
    { id: "orders", icon: "ShoppingCart", label: "Orders", href: "/admin/orders" },
    { id: "customers", icon: "Users", label: "Customers", href: "/admin/customers" },
    { id: "payments", icon: "CreditCard", label: "Payments", href: "/admin/payments" },
    { id: "analytics", icon: "ChartNoAxesCombined", label: "Analytics", href: "/admin/analytics" },
    { id: "articles", icon: "BookOpen", label: "Articles", href: "/admin/articles" },
    { id: "help", icon: "CircleHelp", label: "Bantuan", href: "/admin/help" },
    { id: "settings", icon: "Settings", label: "Settings", href: "/admin/settings" },
  ];
  if (!menuItems.some((item) => item.href === "/admin/help")) {
    menuItems.splice(7, 0, { id: "help", icon: "CircleHelp", label: "Bantuan", href: "/admin/help" });
  }
  if (!menuItems.some((item) => item.href === "/admin/notifications")) {
    const ordersIndex = menuItems.findIndex((item) => item.href === "/admin/orders");
    menuItems.splice(ordersIndex >= 0 ? ordersIndex + 1 : menuItems.length, 0, {
      id: "notifications", icon: "Mail", label: "Notifikasi", href: "/admin/notifications",
    });
  }
  if (!menuItems.some((item) => item.href === "/admin/articles")) {
    menuItems.splice(6, 0, { id: "articles", icon: "BookOpen", label: "Articles", href: "/admin/articles" });
  }
  if (!menuItems.some((item) => item.href === "/admin/analytics")) {
    menuItems.splice(1, 0, { id: "analytics", icon: "ChartNoAxesCombined", label: "Analytics", href: "/admin/analytics" });
  }
  if (!menuItems.some((item) => item.href === "/admin/reviews")) {
    menuItems.splice(5, 0, { id: "reviews", icon: "MessageSquareText", label: "Ulasan pelanggan", href: "/admin/reviews" });
  }
  if (!menuItems.some((item) => item.href === "/admin/vouchers")) {
    menuItems.splice(3, 0, { id: "vouchers", icon: "TicketPercent", label: "Vouchers", href: "/admin/vouchers" });
  }
  if (!menuItems.some((item) => item.href === "/admin/roles")) {
    const settingsIndex = menuItems.findIndex((item) => item.href === "/admin/settings");
    menuItems.splice(settingsIndex >= 0 ? settingsIndex + 1 : menuItems.length, 0, {
      id: "roles", icon: "Users", label: "Roles & Permissions", href: "/admin/roles",
    });
  }
  if (!menuItems.some((item) => item.href === "/admin/backup")) {
    const settingsIndex = menuItems.findIndex((item) => item.href === "/admin/settings");
    menuItems.splice(settingsIndex >= 0 ? settingsIndex + 1 : menuItems.length, 0, {
      id: "backup", icon: "Database", label: "Backup & Restore", href: "/admin/backup",
    });
  }
  // Resolve the signed-in user's effective permission codes and only expose
  // sidebar entries whose module has at least one granted permission.
  const currentUser = demoSession
    ? { id: demoSession.userId }
    : userId ? await ensureCurrentUser() : null;
  const grantedRows = currentUser && storeId
    ? await db.select({ code: permissions.code, module: permissions.module, roleCode: roles.code })
        .from(userRoles)
        .innerJoin(roles, eq(userRoles.roleId, roles.id))
        .innerJoin(rolePermissions, eq(rolePermissions.roleId, roles.id))
        .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
        .where(and(eq(userRoles.userId, currentUser.id), eq(userRoles.storeId, storeId), eq(roles.storeId, storeId)))
    : [];
  const isFullAdmin = grantedRows.some((row) => row.roleCode === "store_admin");
  const normalizePermissionKey = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");
  const permissionModules = new Set(grantedRows.map((row) => normalizePermissionKey(row.module)));
  const permissionCodes = new Set(grantedRows.map((row) => row.code.toLowerCase()));
  const permissionModulesFromCodes = new Set(grantedRows.map((row) => row.code.split(/[._]/)[0].toLowerCase()));
  const menuModuleAliases: Record<string, string[]> = {
    "/admin": ["dashboard", "overview", "store"],
    "/admin/products": ["product", "products", "catalog"],
    "/admin/categories": ["category", "categories", "catalog"],
    "/admin/orders": ["order", "orders"],
    "/admin/customers": ["customer", "customers"],
    "/admin/payments": ["payment", "payments"],
    "/admin/analytics": ["analytics", "report", "reports"],
    "/admin/articles": ["article", "articles", "content", "cms"],
    "/admin/help": ["help", "support"],
    "/admin/settings": ["setting", "settings", "store"],
    "/admin/notifications": ["notification", "notifications", "order"],
    "/admin/reviews": ["review", "reviews"],
    "/admin/vouchers": ["voucher", "vouchers", "promotion", "promotions"],
    "/admin/roles": ["role", "roles", "permission", "permissions"],
    "/admin/backup": ["backup", "restore", "setting", "settings"],
  };
  const visibleMenuItems = menuItems.filter((item) => {
    if (isFullAdmin) return true;
    const aliases = menuModuleAliases[item.href];
    if (!aliases) return permissionCodes.has(item.href.replace("/admin/", "").replaceAll("/", ".") + ".read");
    return aliases.some((alias) => permissionModules.has(alias) ||
      [...permissionCodes].some((code) => code.startsWith(alias + ".") || code.startsWith(alias + "_")));
  });
  const settings = {
    siteName: saved.siteName || "Costa Commerce",
    logoUrl: saved.logoUrl || "",
    darkLogoUrl: saved.darkLogoUrl || "",
    primaryColor: saved.primaryColor || "#171717",
    sidebarColor: saved.sidebarColor || "#ffffff",
    accentColor: saved.accentColor || "#f5f5f4",
    menuItems: visibleMenuItems,
  };
  return <AdminShell isDemoSession={isDemoSession} settings={settings}>{children}</AdminShell>;
}
