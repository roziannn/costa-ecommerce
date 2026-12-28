import "server-only";

import { inArray } from "drizzle-orm";
import { db } from "@/db/client";
import { permissions, rolePermissions, roles } from "@/db/schema";

type MenuItem = {
  label: string;
  href: string;
};

/**
 * Ensures every registered admin menu module has the standard CRUD catalogue.
 * Existing module-specific permissions are preserved; missing CRUD entries are added.
 */
export async function ensureMenuCrudPermissions(menuItems: MenuItem[]) {
  const definitions = new Map<string, { code: string; name: string; module: string }>();
  const actions = [
    { action: "read", label: "Lihat" },
    { action: "create", label: "Tambah" },
    { action: "update", label: "Ubah" },
    { action: "delete", label: "Hapus" },
  ] as const;

  for (const item of menuItems) {
    const segments = item.href.split("?")[0].split("/").filter(Boolean);
    const route = segments.at(-1);
    if (!route || route === "admin") continue;

    const moduleCode = route.toLowerCase().replace(/[^a-z0-9_-]/g, "");
    if (!moduleCode) continue;

    for (const { action, label } of actions) {
      const code = `${moduleCode}.${action}`;
      definitions.set(code, {
        code,
        name: `${label} ${item.label}`,
        module: item.label,
      });
    }
  }

  if (!definitions.size) return;

  const codes = [...definitions.keys()];
  await db.insert(permissions)
    .values([...definitions.values()])
    .onConflictDoNothing({ target: permissions.code });

  // Newly generated permissions remain available to the locked primary admin role.
  const [permissionRows, adminRoles] = await Promise.all([
    db.select({ id: permissions.id }).from(permissions).where(inArray(permissions.code, codes)),
    db.select({ id: roles.id }).from(roles).where(inArray(roles.code, ["store_admin"])),
  ]);
  if (permissionRows.length && adminRoles.length) {
    await db.insert(rolePermissions)
      .values(adminRoles.flatMap((role) => permissionRows.map((permission) => ({ roleId: role.id, permissionId: permission.id }))))
      .onConflictDoNothing();
  }
}
