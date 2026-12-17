import Link from "next/link";
import { and, asc, count, desc, eq, ilike, or } from "drizzle-orm";
import { Search } from "lucide-react";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";

import { db } from "@/db/client";
import { categories, stores } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";
import AdminDataTable, { type AdminTableColumn } from "@/components/admin/admin-data-table";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import EditCategoryModal from "@/components/admin/edit-category-modal";
import AddCategoryModal from "@/components/admin/add-category-modal";

type SearchParams = Promise<{ q?: string; page?: string; created?: string; updated?: string; error?: string }>;
type CategoryRow = { id: string; name: string; slug: string; description: string | null; parentId: string | null; isActive: boolean; updatedAt: Date };

async function getStore() {
  const { userId } = await auth();
  if (userId) return (await requireStorePermission("products.read")).store;
  if (!(await getDemoAdminSession())) redirect("/admin-login");
  const [store] = await db.select({ id: stores.id }).from(stores)
    .where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  if (!store) throw new Error("Store not found.");
  return store;
}

export default async function CategoriesPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const store = await getStore();
  const query = params.q?.trim() ?? "";
  const pageSize = 10;
  const requestedPage = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const filters = [eq(categories.storeId, store.id)];
  if (query) filters.push(or(ilike(categories.name, `%${query}%`), ilike(categories.slug, `%${query}%`))!);

  const [totalResult, parentRows] = await Promise.all([
    db.select({ value: count() }).from(categories).where(and(...filters)),
    db.select({ id: categories.id, name: categories.name }).from(categories)
      .where(and(eq(categories.storeId, store.id), eq(categories.isActive, true))).orderBy(asc(categories.name)),
  ]);
  const totalCount = totalResult[0].value;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const currentPage = Math.min(requestedPage, totalPages);
  const rows = await db.select({
    id: categories.id,
    name: categories.name,
    slug: categories.slug,
    description: categories.description,
    parentId: categories.parentId,
    isActive: categories.isActive,
    updatedAt: categories.updatedAt,
  }).from(categories).where(and(...filters)).orderBy(desc(categories.updatedAt), asc(categories.name))
    .limit(pageSize).offset((currentPage - 1) * pageSize);

  const columns: AdminTableColumn<CategoryRow>[] = [
    { key: "name", header: "Category name", render: (row) => <span className="font-semibold text-foreground">{row.name}</span> },
    { key: "slug", header: "Slug", render: (row) => <span className="text-muted-foreground">{row.slug}</span> },
    { key: "parent", header: "Type", render: (row) => row.parentId ? <span className="text-muted-foreground">Subcategory</span> : <span className="text-muted-foreground">Parent category</span> },
    { key: "status", header: "Status", render: (row) => <Badge variant={row.isActive ? "success" : "secondary"} className="min-w-[66px] justify-center">{row.isActive ? "Active" : "Inactive"}</Badge> },
    { key: "updated", header: "Updated at", cellClassName: "whitespace-nowrap px-4 py-4 text-[11px] text-muted-foreground", render: (row) => new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", year: "numeric" }).format(row.updatedAt) },
    { key: "action", header: "Action", cellClassName: "px-4 py-3 text-right", render: (row) => <EditCategoryModal category={row} parentCategories={parentRows}/> },
  ];

  const errors: Record<string, string> = {
    validation: "Please enter a valid category name.",
    parent: "Selected parent category is invalid.",
    duplicate: "A category with this slug already exists.",
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div><h1 className="text-xl font-semibold tracking-tight text-foreground">Categories</h1></div>
      </div>

      {params.created && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-700">Category created successfully.</div>}
      {params.updated && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-700">Category status updated.</div>}
      {params.error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">{errors[params.error] ?? "Unable to process category."}</div>}

      <AdminDataTable
        rows={rows as CategoryRow[]} columns={columns} page={currentPage} totalPages={totalPages} totalCount={totalCount}
        basePath="/admin/categories" query={query} minWidth="850px"
        emptyTitle={query ? "No matching categories" : "No categories yet"}
        emptyDescription="Categories you create will appear in this table."
        toolbar={<div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><form action="/admin/categories" method="get" className="flex items-center"><div className="relative w-full sm:w-[330px]"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"/><Input aria-label="Search categories" name="q" defaultValue={query} placeholder="Search categories..." className="h-9 w-full rounded-md border border-border bg-card pl-9 pr-3 text-[11px] text-foreground outline-none placeholder:text-muted-foreground focus:border-stone-400 focus:ring-2 focus:ring-stone-100"/></div></form><AddCategoryModal parentCategories={parentRows}/></div>}
      />
    </div>
  );
}
