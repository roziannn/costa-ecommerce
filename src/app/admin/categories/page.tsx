import Link from "next/link";
import { and, asc, count, desc, eq, ilike, or } from "drizzle-orm";
import { Boxes, Plus, Search } from "lucide-react";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";

import { db } from "@/db/client";
import { categories, stores } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";
import AdminDataTable, { type AdminTableColumn } from "@/components/admin/admin-data-table";
import { createCategory, toggleCategoryStatus } from "./actions";

type SearchParams = Promise<{ q?: string; status?: string; page?: string; created?: string; updated?: string; error?: string }>;
type CategoryRow = { id: string; name: string; slug: string; parentId: string | null; isActive: boolean; updatedAt: Date };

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
  const status = ["active", "inactive"].includes(params.status ?? "") ? params.status! : "";
  const pageSize = 10;
  const requestedPage = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const filters = [eq(categories.storeId, store.id)];
  if (status) filters.push(eq(categories.isActive, status === "active"));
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
    parentId: categories.parentId,
    isActive: categories.isActive,
    updatedAt: categories.updatedAt,
  }).from(categories).where(and(...filters)).orderBy(desc(categories.updatedAt), asc(categories.name))
    .limit(pageSize).offset((currentPage - 1) * pageSize);

  const columns: AdminTableColumn<CategoryRow>[] = [
    { key: "number", header: "No.", headerClassName: "w-14 px-4 py-3.5", cellClassName: "px-4 py-4 text-slate-400", render: (_row, index) => index + 1 },
    { key: "name", header: "Category name", render: (row) => <span className="font-semibold text-slate-800">{row.name}</span> },
    { key: "slug", header: "Slug", render: (row) => <span className="text-slate-500">{row.slug}</span> },
    { key: "parent", header: "Type", render: (row) => row.parentId ? <span className="text-slate-600">Subcategory</span> : <span className="text-slate-400">Parent category</span> },
    { key: "status", header: "Status", render: (row) => <span className={`inline-flex min-w-[66px] justify-center rounded-md px-2.5 py-1 text-[10px] font-semibold ${row.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{row.isActive ? "Active" : "Inactive"}</span> },
    { key: "updated", header: "Updated at", cellClassName: "whitespace-nowrap px-4 py-4 text-[11px] text-slate-500", render: (row) => new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", year: "numeric" }).format(row.updatedAt) },
    { key: "action", header: "Action", cellClassName: "px-4 py-3 text-right", render: (row) => <form action={toggleCategoryStatus}><input type="hidden" name="categoryId" value={row.id}/><input type="hidden" name="active" value={String(!row.isActive)}/><button className={row.isActive ? "rounded-md px-2.5 py-1.5 text-[10px] font-semibold text-rose-600 hover:bg-rose-50" : "rounded-md px-2.5 py-1.5 text-[10px] font-semibold text-emerald-700 hover:bg-emerald-50"}>{row.isActive ? "Deactivate" : "Activate"}</button></form> },
  ];

  const errors: Record<string, string> = {
    validation: "Please enter a valid category name.",
    parent: "Selected parent category is invalid.",
    duplicate: "A category with this slug already exists.",
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div><h1 className="text-xl font-semibold tracking-tight text-slate-900">Categories</h1><p className="mt-0.5 text-xs text-slate-500">{totalCount.toLocaleString("id-ID")} categories in your catalog</p></div>
      </div>

      {params.created && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-700">Category created successfully.</div>}
      {params.updated && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-700">Category status updated.</div>}
      {params.error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">{errors[params.error] ?? "Unable to process category."}</div>}

      <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="mb-4 flex items-center gap-2"><div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600"><Plus size={16}/></div><div><h2 className="text-sm font-semibold text-slate-800">Add category</h2><p className="text-[11px] text-slate-500">Create a category or a nested subcategory.</p></div></div>
        <form action={createCategory} className="grid gap-3 md:grid-cols-[1fr_1fr_1.2fr_auto] md:items-end">
          <div><label htmlFor="category-name" className="mb-1.5 block text-[11px] font-medium text-slate-600">Category name *</label><input id="category-name" name="name" required minLength={2} maxLength={140} placeholder="e.g. Clothing" className="h-9 w-full rounded-md border border-slate-200 px-3 text-xs outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-50"/></div>
          <div><label htmlFor="category-parent" className="mb-1.5 block text-[11px] font-medium text-slate-600">Parent category</label><select id="category-parent" name="parentId" className="h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-600 outline-none focus:border-blue-300"><option value="">None (main category)</option>{parentRows.map((item)=><option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
          <div><label htmlFor="category-description" className="mb-1.5 block text-[11px] font-medium text-slate-600">Description</label><input id="category-description" name="description" maxLength={2000} placeholder="Optional description" className="h-9 w-full rounded-md border border-slate-200 px-3 text-xs outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-50"/></div>
          <button type="submit" className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-blue-600 px-4 text-xs font-semibold text-white transition hover:bg-blue-700"><Plus size={14}/> Add category</button>
        </form>
      </section>

      <AdminDataTable
        rows={rows as CategoryRow[]} columns={columns} page={currentPage} totalPages={totalPages} totalCount={totalCount}
        basePath="/admin/categories" query={query} status={status} minWidth="850px"
        emptyTitle={query || status ? "No matching categories" : "No categories yet"}
        emptyDescription="Categories you create will appear in this table."
        toolbar={<><div className="flex items-center gap-2 text-xs font-semibold text-slate-700">Category list <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">{rows.length} shown</span></div><form action="/admin/categories" method="get" className="flex flex-col gap-2 sm:flex-row sm:items-center"><div className="relative w-full sm:w-[260px]"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input name="q" defaultValue={query} placeholder="Search categories..." className="h-9 w-full rounded-md border border-slate-200 bg-white pl-9 pr-3 text-[11px] text-slate-700 outline-none placeholder:text-slate-400 focus:border-blue-300 focus:ring-2 focus:ring-blue-50"/></div><label htmlFor="category-status" className="text-[11px] text-slate-500">Status</label><select id="category-status" name="status" defaultValue={status} className="h-9 rounded-md border border-slate-200 bg-white px-2 text-[11px] text-slate-600 outline-none focus:border-blue-300"><option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></select><button className="h-9 rounded-md border border-slate-200 px-3 text-[11px] font-medium text-slate-600 hover:bg-slate-50">Apply</button></form></>}
      />
    </div>
  );
}
