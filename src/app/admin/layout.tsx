import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import {
  AuthorizationError,
  requireStorePermission,
} from "@/lib/auth/authorization";

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  try {
    await requireStorePermission("store.read");
  } catch (error) {
    if (error instanceof AuthorizationError && error.statusCode === 403) {
      redirect("/");
    }

    throw error;
  }

  return <>{children}</>;
}
