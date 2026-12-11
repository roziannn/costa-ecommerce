import { auth } from "@clerk/nextjs/server";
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

  return <AdminShell isDemoSession={isDemoSession}>{children}</AdminShell>;
}
