import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { Plus, FileText, ExternalLink } from "lucide-react";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";

import { db } from "@/db/client";
import { pages, stores } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { deletePage } from "./actions";
import AdminFlashMessage from "@/components/admin/admin-flash-message";

async function getStoreId() {
  const { userId } = await auth();
  if (userId) return (await requireStorePermission("products.read")).store.id;
  if (!(await getDemoAdminSession())) redirect("/admin-login");
  const [store] = await db.select({ id: stores.id }).from(stores)
    .where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  if (!store) throw new Error("Store not found.");
  return store.id;
}

export default async function PagesPage({ searchParams }: { searchParams: Promise<{ error?: string; deleted?: string }> }) {
  const [storeId, params] = await Promise.all([getStoreId(), searchParams]);
  const rows = await db.select().from(pages).where(eq(pages.storeId, storeId)).orderBy(desc(pages.updatedAt));
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-xl font-semibold tracking-tight text-foreground">Page Config</h1><p className="mt-1 text-xs text-muted-foreground">Manage landing pages, URL paths, content sections, and publishing status.</p></div><Link href="/admin/pages/new" className={buttonVariants()}><Plus size={15}/> Create page</Link></div>
      {params.deleted && <AdminFlashMessage message="Halaman berhasil dihapus."/>}
      {params.error && <AdminFlashMessage variant="error" message="Terjadi kesalahan saat memproses halaman."/>}
      <Card className="overflow-hidden">
        <div className="grid grid-cols-[minmax(0,1fr)_130px_150px_110px] gap-4 border-b border-border bg-muted/50 px-5 py-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"><span>Page</span><span>Path</span><span>Updated</span><span>Status</span></div>
        {rows.length ? rows.map((page) => (
          <div key={page.id} className="grid grid-cols-[minmax(0,1fr)_130px_150px_110px] items-center gap-4 border-b border-border px-5 py-4 last:border-0">
            <div className="flex min-w-0 items-center gap-3"><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground"><FileText size={17}/></div><div className="min-w-0"><Link href={`/admin/pages/${page.id}`} className="truncate text-sm font-semibold text-foreground hover:underline">{page.title}</Link><p className="mt-0.5 text-[11px] text-muted-foreground">Created {new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(page.createdAt)}</p></div></div>
            <span className="truncate text-xs text-muted-foreground">/{page.slug}</span>
            <span className="text-xs text-muted-foreground">{new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(page.updatedAt)}</span>
            <div className="flex items-center gap-2"><Badge variant={page.status === "published" ? "success" : "warning"}>{page.status === "published" ? "Published" : "Draft"}</Badge><form action={deletePage}><input type="hidden" name="pageId" value={page.id}/><button type="submit" aria-label={`Delete ${page.title}`} className="hidden text-xs text-destructive hover:underline sm:inline">Delete</button></form></div>
          </div>
        )) : <div className="px-6 py-16 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-muted-foreground"><FileText size={21}/></div><h2 className="mt-4 text-sm font-semibold text-foreground">No pages created yet</h2><p className="mt-1 text-xs text-muted-foreground">Create your first page and start adding content sections.</p><Link href="/admin/pages/new" className={buttonVariants({ className: "mt-5" })}><Plus size={15}/> Create your first page</Link></div>}
      </Card>
      <p className="text-[11px] text-muted-foreground">Pages and sections are saved per store. Public storefront rendering is a separate next step.</p>
    </div>
  );
}
