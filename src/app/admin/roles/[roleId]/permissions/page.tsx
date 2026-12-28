import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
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

  const permissionList = (
    <section className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold">Daftar permission</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">{catalogue.length} permission dalam {Object.keys(grouped).length} menu</p>
        </div>
      </div>
      {Object.entries(grouped).map(([module, items], index) => (
        <div key={module} className={index > 0 ? "border-t border-border" : ""}>
          <div className="bg-muted/30 px-4 py-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{module}</h3>
          </div>
          <div className="divide-y divide-border/70">
            {items.map((permission) => (
              <label
                key={permission.id}
                className={`flex items-center gap-3 px-4 py-3 transition-colors ${locked ? "cursor-not-allowed opacity-70" : "cursor-pointer hover:bg-muted/30"}`}
              >
                <input
                  type="checkbox"
                  name={locked ? undefined : "permissionIds"}
                  value={permission.id}
                  defaultChecked={selected.has(permission.id)}
                  disabled={locked}
                  className="h-4 w-4 shrink-0 accent-primary"
                />
                <span className="min-w-0 flex-1 text-sm">{permission.name}</span>
                <code className="hidden text-[11px] text-muted-foreground sm:block">{permission.code}</code>
              </label>
            ))}
          </div>
        </div>
      ))}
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
          Role sistem dikunci. Daftar permission ditampilkan sebagai referensi dan tidak dapat diubah.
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
