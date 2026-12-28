import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { roles } from "@/db/schema";
import { requireStoreRole } from "@/lib/auth/authorization";
import { CreateRoleModal } from "./create-role-modal";

export default async function RolesPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const store = (await requireStoreRole(["store_admin"])).store;
  const rows = await db.select().from(roles).where(eq(roles.storeId, store.id)).orderBy(asc(roles.name));
  const params = await searchParams;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Roles & Permissions</h1>
          <p className="mt-1 text-xs text-muted-foreground">Atur role dan akses menu untuk setiap role admin.</p>
        </div>
        <CreateRoleModal />
      </div>

      {params.saved && <p role="status" className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm">Role berhasil dibuat.</p>}
      {params.error && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm">Tidak dapat memproses role. Periksa data dan coba lagi.</p>}

      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border px-4 py-3">
          <h2 className="text-sm font-semibold">Daftar role <span className="ml-1 text-muted-foreground">({rows.length})</span></h2>
        </div>
        {rows.length ? (
          <div className="divide-y divide-border">
            {rows.map((role) => (
              <div key={role.id} className="flex items-center justify-between gap-4 px-4 py-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium">{role.name}</p>
                    {role.isSystem && <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">System</span>}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{role.code}{role.description ? ` · ${role.description}` : ""}</p>
                </div>
                <Link href={`/admin/roles/${role.id}/permissions`} aria-label={`Atur permission ${role.name}`} title="Atur permission" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border text-muted-foreground transition hover:bg-accent hover:text-foreground">
                  <span aria-hidden>⚙</span>
                </Link>
              </div>
            ))}
          </div>
        ) : (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">Belum ada role pada store ini.</p>
        )}
      </section>
    </div>
  );
}
