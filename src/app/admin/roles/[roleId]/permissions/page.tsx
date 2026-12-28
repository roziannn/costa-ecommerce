import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { and, asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";

import { db } from "@/db/client";
import { ensureMenuCrudPermissions } from "@/lib/auth/admin-permissions";
import { permissions, rolePermissions, roles, storeSettings } from "@/db/schema";
import { getMenuPermissionAliases, normalizePermissionKey, type SavedAdminMenuItem } from "@/lib/auth/admin-menu";
import { requireStorePermission } from "@/lib/auth/authorization";
import { saveRolePermissions } from "../../actions";
import { PermissionGroup } from "./permission-group";

type PageProps = {
  params: Promise<{ roleId: string }>;
  searchParams: Promise<{ saved?: string }>;
};

export default async function RolePermissionsPage({ params, searchParams }: PageProps) {
  const store = (await requireStorePermission("roles.update")).store;
  const { roleId } = await params;

  const [role] = await db
    .select()
    .from(roles)
    .where(and(eq(roles.id, roleId), eq(roles.storeId, store.id)))
    .limit(1);

  if (!role) notFound();

  const [preference] = await db
    .select({ settingValue: storeSettings.settingValue })
    .from(storeSettings)
    .where(and(eq(storeSettings.storeId, store.id), eq(storeSettings.settingKey, "admin_preferences")))
    .limit(1);
  const savedSettings = (preference?.settingValue ?? {}) as { menuItems?: SavedAdminMenuItem[] };
  const menuItems = savedSettings.menuItems ?? [];

  await ensureMenuCrudPermissions(menuItems);

  const catalogue = (await db
    .select()
    .from(permissions)
    .orderBy(asc(permissions.module), asc(permissions.name)))
    .filter((permission) => permission.code !== "cms.manage");

  const assigned = await db
    .select({ permissionId: rolePermissions.permissionId })
    .from(rolePermissions)
    .where(eq(rolePermissions.roleId, role.id));

  const selected = new Set(assigned.map((item) => item.permissionId));
  const locked = role.code === "store_admin";
  const assignedToMenu = new Set<string>();
  const menuGroups = menuItems.map((menu) => {
    const aliases = getMenuPermissionAliases(menu);
    const normalizedAliases = aliases.map(normalizePermissionKey);
    const items = catalogue.filter((permission) => {
      const module = normalizePermissionKey(permission.module);
      const code = permission.code.toLowerCase();
      const matches = normalizedAliases.some((alias, index) =>
        module === alias ||
        code.startsWith(aliases[index].toLowerCase() + ".") ||
        code.startsWith(aliases[index].toLowerCase() + "_") ||
        code === aliases[index].toLowerCase()
      );
      if (matches) assignedToMenu.add(permission.id);
      return matches;
    });
    return { id: menu.id, label: menu.label, items };
  }).filter((group) => group.items.length > 0);
  const remainingPermissions = catalogue.filter((permission) => !assignedToMenu.has(permission.id));
  const groupedCount = menuGroups.length + (remainingPermissions.length ? 1 : 0);
  const query = await searchParams;

  const permissionList = (
    <section className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="border-b border-border px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold">Daftar permission</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {catalogue.length} permission dalam {groupedCount} menu
          </p>
        </div>
      </div>
      {menuGroups.map(({ id, label, items }) => (
        <PermissionGroup
          key={id}
          module={label}
          items={items.map(({ id, name, code }) => ({ id, name, code }))}
          selectedIds={items.filter((item) => selected.has(item.id)).map((item) => item.id)}
          locked={locked}
        />
      ))}
      {remainingPermissions.length > 0 ? (
        <PermissionGroup
          module="Other permissions"
          items={remainingPermissions.map(({ id, name, code }) => ({ id, name, code }))}
          selectedIds={remainingPermissions.filter((item) => selected.has(item.id)).map((item) => item.id)}
          locked={locked}
        />
      ) : null}
      {catalogue.length === 0 ? (
        <p className="px-4 py-10 text-center text-sm text-muted-foreground">
          Katalog permission masih kosong. Jalankan migration RBAC terlebih dahulu.
        </p>
      ) : null}
    </section>
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Link
          href="/admin/roles"
          className={buttonVariants({ variant: "outline", size: "icon", className: "text-muted-foreground" })}
          aria-label="Kembali ke daftar role"
        >
          <ArrowLeft size={17} />
        </Link>
        <div>
          <h1 className="text-xl font-semibold">Permission: {role.name}</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            Pilih menu dan tindakan yang boleh dilakukan role ini.
          </p>
        </div>
      </div>

      {query.saved ? (
        <p role="status" className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm">
          Permission berhasil diperbarui.
        </p>
      ) : null}

      {locked ? (
        <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm">
          Role administrator utama dikunci agar akses admin tidak terhapus.
        </p>
      ) : null}

      {locked ? (
        permissionList
      ) : (
        <form action={saveRolePermissions} className="space-y-4">
          <input type="hidden" name="roleId" value={role.id} />
          {permissionList}
          <div className="sticky bottom-4 flex justify-end rounded-xl border border-border bg-card/95 p-3 shadow-lg backdrop-blur">
            <button type="submit" className="h-10 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground">
              Simpan permission
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
