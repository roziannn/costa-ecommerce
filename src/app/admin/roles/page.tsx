import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { roles } from "@/db/schema";
import { requireAnyStorePermission } from "@/lib/auth/authorization";
import { CreateRoleModal } from "./create-role-modal";
import { InviteAdminModal } from "./invite-admin-modal";

export default async function RolesPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const { store, user } = await requireAnyStorePermission(["roles.read", "roles.view"]);
  const rows = await db.select().from(roles).where(eq(roles.storeId, store.id)).orderBy(asc(roles.name));
  const params = await searchParams;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Roles & Permissions</h1>
          <p className="mt-1 text-xs text-muted-foreground">Atur role dan akses menu untuk setiap role admin.</p>
        </div>
        <div className="flex flex-wrap gap-2"><CreateRoleModal /></div>
      </div>

      {params.saved && <p role="status" className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm">Role berhasil dibuat.</p>}
      {params.error && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm">Tidak dapat memproses role. Periksa data dan coba lagi.</p>}

      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <h2 className="text-sm font-semibold">Daftar role <span className="ml-1 text-muted-foreground">({rows.length})</span></h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Nama role</th>
                <th scope="col" className="px-4 py-3 font-medium">Kode</th>
                <th scope="col" className="px-4 py-3 font-medium">Deskripsi</th>
                <th scope="col" className="px-4 py-3 font-medium">Tipe</th>
                <th scope="col" className="px-4 py-3 font-medium">Created by</th>
                <th scope="col" className="px-4 py-3 font-medium">Created date</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.length ? rows.map((role) => (
                <tr key={role.id} className="transition-colors hover:bg-muted/30">
                  <td className="px-4 py-3.5 font-medium">{role.name}</td>
                  <td className="px-4 py-3.5"><code className="rounded bg-muted px-1.5 py-1 text-xs">{role.code}</code></td>
                  <td className="max-w-[360px] px-4 py-3.5 text-muted-foreground">{role.description || "NA"}</td>
                  <td className="px-4 py-3.5">
                    {role.isSystem
                      ? <span className="inline-flex rounded-full bg-muted px-2 py-1 text-[10px] font-medium text-muted-foreground">System</span>
                      : <span className="text-xs text-muted-foreground">Custom</span>}
                  </td>
                  <td className="px-4 py-3.5 text-muted-foreground">{role.createdBy || "NA"}</td>
                  <td className="px-4 py-3.5 whitespace-nowrap text-muted-foreground">{new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", year: "numeric" }).format(role.createdAt)}</td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex items-center gap-2">
                    {!["store_admin", "customer"].includes(role.code) && <InviteAdminModal role={{id:role.id,name:role.name,code:role.code}} adminEmail={user.email} />}
                    <Link href={`/admin/roles/${role.id}/permissions`} aria-label={`Atur permission ${role.name}`} title="Atur permission" className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground transition hover:bg-accent hover:text-foreground">
                      <span aria-hidden>⚙</span>
                    </Link>
                    </div>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-muted-foreground">Belum ada role pada store ini.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
