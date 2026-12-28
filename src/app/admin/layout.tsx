import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";

import { db } from "@/db/client";
import { buildAdminAccessSnapshot } from "@/lib/auth/admin-menu";
import { ensureMenuCrudPermissions } from "@/lib/auth/admin-permissions";
import { permissions, rolePermissions, roles, stores, storeSettings, userRoles, users } from "@/db/schema";
import {
  AuthorizationError,
  requireStorePermission,
} from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";
import AdminShell from "@/components/admin/admin-shell";

export default async function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const demoSession = await getDemoAdminSession();
  if (!demoSession) redirect("/admin-login");

  try {
    await requireStorePermission("store.read");
  } catch (error) {
    if (error instanceof AuthorizationError && error.statusCode === 403) redirect("/");
    if (error instanceof AuthorizationError && error.statusCode === 401) redirect("/admin-login");
    throw error;
  }

  const [store] = await db.select({ id: stores.id }).from(stores)
    .where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  const storeId = store?.id;
  const [preference] = storeId
    ? await db.select({ settingValue: storeSettings.settingValue }).from(storeSettings)
        .where(and(eq(storeSettings.storeId, storeId), eq(storeSettings.settingKey, "admin_preferences"))).limit(1)
    : [];
  const saved = (preference?.settingValue ?? {}) as {
    siteName?: string; logoUrl?: string; darkLogoUrl?: string; primaryColor?: string; sidebarColor?: string; accentColor?: string;
    menuItems?: { id: string; label: string; href: string; icon?: string }[];
  };
  await ensureMenuCrudPermissions(saved.menuItems ?? []);
  const currentUser = {
    id: demoSession.userId,
    email: demoSession.email,
    fullName: demoSession.fullName,
  };
  const [accountRecord] = await db.select({ email: users.email, fullName: users.fullName, createdAt: users.createdAt })
    .from(users).where(eq(users.id, currentUser.id)).limit(1);
  const accountProfile = {
    fullName: accountRecord?.fullName || currentUser.fullName || "Admin",
    email: accountRecord?.email || currentUser.email || "",
    joinedAt: accountRecord?.createdAt ?? null,
  };
  const grantedRows = demoSession.access?.permissions
    ? demoSession.access.permissions
    : storeId
      ? await db.selectDistinct({ code: permissions.code, module: permissions.module })
          .from(userRoles)
          .innerJoin(roles, eq(userRoles.roleId, roles.id))
          .innerJoin(rolePermissions, eq(rolePermissions.roleId, roles.id))
          .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
          .where(and(eq(userRoles.userId, currentUser.id), eq(userRoles.storeId, storeId), eq(roles.storeId, storeId)))
      : [];
  const access = buildAdminAccessSnapshot(currentUser, grantedRows, saved.menuItems ?? []);
  const settings = {
    siteName: saved.siteName || "Costa Commerce",
    logoUrl: saved.logoUrl || "",
    darkLogoUrl: saved.darkLogoUrl || "",
    primaryColor: saved.primaryColor || "#171717",
    sidebarColor: saved.sidebarColor || "#ffffff",
    accentColor: saved.accentColor || "#f5f5f4",
    menuItems: access.sidebar,
  };
  return <AdminShell isDemoSession={true} settings={settings} access={access} accountProfile={accountProfile}>{children}</AdminShell>;
}
