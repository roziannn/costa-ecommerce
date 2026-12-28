import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";

import { db } from "@/db/client";
import { buildAdminAccessSnapshot } from "@/lib/auth/admin-menu";
import { permissions, rolePermissions, roles, stores, storeSettings, userRoles, users } from "@/db/schema";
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
  const currentUser = demoSession
    ? { id: demoSession.userId, email: demoSession.email, fullName: demoSession.fullName }
    : userId ? await ensureCurrentUser() : null;
  const [accountRecord] = currentUser
    ? await db.select({ email: users.email, fullName: users.fullName, createdAt: users.createdAt })
        .from(users).where(eq(users.id, currentUser.id)).limit(1)
    : [];
  const accountProfile = currentUser ? {
    fullName: accountRecord?.fullName || currentUser.fullName || "Admin",
    email: accountRecord?.email || currentUser.email || "",
    joinedAt: accountRecord?.createdAt ?? null,
  } : null;
  const grantedRows = demoSession?.access?.permissions
    ? demoSession.access.permissions
    : currentUser && storeId
      ? await db.selectDistinct({ code: permissions.code, module: permissions.module })
          .from(userRoles)
          .innerJoin(roles, eq(userRoles.roleId, roles.id))
          .innerJoin(rolePermissions, eq(rolePermissions.roleId, roles.id))
          .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
          .where(and(eq(userRoles.userId, currentUser.id), eq(userRoles.storeId, storeId), eq(roles.storeId, storeId)))
      : [];
  const access = currentUser
    ? buildAdminAccessSnapshot(currentUser, grantedRows, saved.menuItems ?? [])
    : { user: null, sidebar: [], permissions: [] };
  const visibleMenuItems = access.sidebar;

  const settings = {
    siteName: saved.siteName || "Costa Commerce",
    logoUrl: saved.logoUrl || "",
    darkLogoUrl: saved.darkLogoUrl || "",
    primaryColor: saved.primaryColor || "#171717",
    sidebarColor: saved.sidebarColor || "#ffffff",
    accentColor: saved.accentColor || "#f5f5f4",
    menuItems: visibleMenuItems,
  };
  return <AdminShell isDemoSession={isDemoSession} settings={settings} access={access} accountProfile={accountProfile}>{children}</AdminShell>;
}
