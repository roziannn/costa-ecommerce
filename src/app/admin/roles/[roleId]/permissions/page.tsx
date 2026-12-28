import Link from "next/link";
import { and, asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";

import { db } from "@/db/client";
import { permissions, rolePermissions, roles } from "@/db/schema";
import { requireStoreRole } from "@/lib/auth/authorization";
import { saveRolePermissions } from "../../actions";

type PageProps = {
  params: Promise<{ roleId: string }>;
  searchParams: Promise<{ saved?: string }>;
};

export default async function RolePermissionsPage({ params, searchParams }: PageProps) {
  const store = (await requireStoreRole(["store_admin"])).store;
  const { roleId } = await params;

  const [role] = await db
    .select()
    .from(roles)
    .where(and(eq(roles.id, roleId), eq(roles.storeId, store.id)))
    .limit(1);

  if (!role) notFound();

  const catalogue = await db
    .select()
    .from(permissions)
    .orderBy(asc(permissions.module), asc(permissions.name));

  const assigned = await db
    .select({ permissionId: rolePermissions.permissionId })
    .from(rolePermissions)
    .where(eq(rolePermissions.roleId, role.id));

  const selected = new Set(assigned.map((item) => item.permissionId));
  const locked = role.isSystem || role.code === "store_admin";
  const grouped = catalogue.reduce<Record<string, typeof catalogue>>((result, permission) => {
    if (!result[permission.module]) result[permission.module] = [];
    result[permission.module].push(permission);
    return result;
  }, {});
  const query = await searchParams;

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Link
          href="/admin/roles"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-border hover:bg-accent"
          aria-label="Kembali ke daftar role"
        >
          ←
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
          Role sistem dikunci. Daftar permission ditampilkan sebagai referensi dan tidak dapat diubah.
        </p>
      ) : null}

      {locked ? (
        <div className="space-y-4">
          {Object.entries(grouped).map(([module, items]) => (
            <section key={module} className="overflow-hidden rounded-xl border border-border bg-card">
              <div className="border-b border-border px-4 py-3"><h2 className="text-sm font-semibold">{module}</h2></div>
              <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((permission) => (
                  <label key={permission.id} className="flex cursor-not-allowed items-start gap-3 rounded-lg border border-border p-3 opacity-70">
                    <input type="checkbox" checked={selected.has(permission.id)} disabled readOnly className="mt-0.5 h-4 w-4 accent-primary" />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium">{permission.name}</span>
                      <span className="mt-0.5 block break-all text-[11px] text-muted-foreground">{permission.code}</span>
                    </span>
                  </label>
                ))}
              </div>
            </section>
          ))}
          {catalogue.length === 0 ? <p className="rounded-xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">Katalog permission masih kosong. Jalankan migration RBAC terlebih dahulu.</p> : null}
        </div>
      ) : (
        <form action={saveRolePermissions} className="space-y-4">
          <input type="hidden" name="roleId" value={role.id} />
          {Object.entries(grouped).map(([module, items]) => (
            <section key={module} className="overflow-hidden rounded-xl border border-border bg-card">
              <div className="border-b border-border px-4 py-3"><h2 className="text-sm font-semibold">{module}</h2></div>
              <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((permission) => (
                  <label key={permission.id} className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3 transition hover:bg-accent/50">
                    <input type="checkbox" name="permissionIds" value={permission.id} defaultChecked={selected.has(permission.id)} className="mt-0.5 h-4 w-4 accent-primary" />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium">{permission.name}</span>
                      <span className="mt-0.5 block break-all text-[11px] text-muted-foreground">{permission.code}</span>
                    </span>
                  </label>
                ))}
              </div>
            </section>
          ))}
          {catalogue.length === 0 ? <p className="rounded-xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">Katalog permission masih kosong. Jalankan migration RBAC terlebih dahulu.</p> : null}
          <div className="sticky bottom-4 flex justify-end rounded-xl border border-border bg-card/95 p-3 shadow-lg backdrop-blur">
            <button type="submit" className="h-10 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground">Simpan permission</button>
          </div>
        </form>
      )}
    </div>
  );
}
