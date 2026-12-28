"use server";

import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db/client";
import { permissions, rolePermissions, roles } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";

async function getAccessStore() {
  return requireStorePermission("roles.update");
}

export async function createRole(formData: FormData) {
  const { store, user } = await getAccessStore();
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const code = String(formData.get("code") ?? "").trim().toLowerCase();

  if (name.length < 2 || name.length > 120 || !/^[a-z0-9][a-z0-9_-]{1,78}$/.test(code)) {
    redirect("/admin/roles?error=validation");
  }

  await db.insert(roles).values({
    storeId: store.id,
    name,
    code,
    description: description.slice(0, 1000) || null,
    createdBy: user.fullName || user.email,
    isSystem: false,
  });
  revalidatePath("/admin/roles");
  redirect("/admin/roles?saved=created");
}

export async function saveRolePermissions(formData: FormData) {
  const { store } = await getAccessStore();
  const roleId = String(formData.get("roleId") ?? "");
  // A permission can appear in more than one menu group when aliases overlap.
  // Deduplicate submitted IDs before comparing them with the catalogue query result.
  const selected = [...new Set(formData.getAll("permissionIds").map(String).filter(Boolean))];

  const [role] = await db.select({ id: roles.id, isSystem: roles.isSystem, code: roles.code })
    .from(roles)
    .where(and(eq(roles.id, roleId), eq(roles.storeId, store.id)))
    .limit(1);
  if (!role) redirect("/admin/roles?error=not-found");
  if (role.code === "store_admin") redirect("/admin/roles?error=system-role");

  const allowed = selected.length
    ? await db.select({ id: permissions.id }).from(permissions).where(
        // Permission IDs are resolved against the catalogue below.
        inArray(permissions.id, selected),
      )
    : [];
  if (allowed.length !== selected.length) redirect("/admin/roles?error=invalid-permission");

  await db.transaction(async (tx) => {
    await tx.delete(rolePermissions).where(eq(rolePermissions.roleId, role.id));
    if (selected.length) {
      await tx.insert(rolePermissions).values(
        selected.map((permissionId) => ({ roleId: role.id, permissionId })),
      );
    }
  });

  revalidatePath("/admin/roles");
  revalidatePath(`/admin/roles/${role.id}/permissions`);
  redirect(`/admin/roles/${role.id}/permissions?saved=1`);
}
