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
import EditCategoryModal from "@/components/admin/edit-category-modal";
import AddCategoryModal from "@/components/admin/add-category-modal";

type SearchParams = Promise<{ q?: string; status?: string; sort?: string; page?: string; created?: string; updated?: string; error?: string }>;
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
  const status = ["active", "inactive"].includes(params.status ?? "") ? params.status! : "";
  const sort = ["newest", "oldest", "name_asc", "name_desc"].includes(params.sort ?? "") ? params.sort! : "newest";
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
  const orderBy = {
    newest: [desc(categories.updatedAt)],
    oldest: [asc(categories.updatedAt)],
    name_asc: [asc(categories.name)],
    name_desc: [desc(categories.name)],
  }[sort];
  const rows = await db.select({
    id: categories.id,
    name: categories.name,
    slug: categories.slug,
    description: categories.description,
    parentId: categories.parentId,
    isActive: categories.isActive,
    updatedAt: categories.updatedAt,
  }).from(categories).where(and(...filters)).orderBy(...orderBy)
    .limit(pageSize).offset((currentPage - 1) * pageSize);

  const columns: AdminTableColumn<CategoryRow>[] = [
    { key: "name", header: "Category name", render: (row) => <span className="font-semibold text-slate-800">{row.name}</span> },
    { key: "slug", header: "Slug", render: (row) => <span className="text-slate-500">{row.slug}</span> },
    { key: "parent", header: "Type", render: (row) => row.parentId ? <span className="text-slate-600">Subcategory</span> : <span className="text-slate-400">Parent category</span> },
    { key: "status", header: "Status", render: (row) => <span className={`inline-flex min-w-[66px] justify-center rounded-md px-2.5 py-1 text-[10px] font-semibold ${row.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{row.isActive ? "Active" : "Inactive"}</span> },
    { key: "updated", header: "Updated at", cellClassName: "whitespace-nowrap px-4 py-4 text-[11px] text-slate-500", render: (row) => new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", year: "numeric" }).format(row.updatedAt) },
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
        <div><h1 className="text-xl font-semibold tracking-tight text-slate-900">Categories</h1></div>
      </div>

      {params.created && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-700">Category created successfully.</div>}
      {params.updated && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-700">Category status updated.</div>}
      {params.error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">{errors[params.error] ?? "Unable to process category."}</div>}

      <AdminDataTable
        rows={rows as CategoryRow[]} columns={columns} page={currentPage} totalPages={totalPages} totalCount={totalCount}
        basePath="/admin/categories" query={query} status={status} sort={sort} minWidth="850px"
        emptyTitle={query || status ? "No matching categories" : "No categories yet"}
        emptyDescription="Categories you create will appear in this table."
        toolbar={<div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><form action="/admin/categories" method="get" className="flex flex-col gap-2 sm:flex-row sm:items-center"><div className="relative w-full sm:w-[260px]"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input aria-label="Search categories" name="q" defaultValue={query} placeholder="Search categories..." className="h-9 w-full rounded-md border border-slate-200 bg-white pl-9 pr-3 text-[11px] text-slate-700 outline-none placeholder:text-slate-400 focus:border-blue-300 focus:ring-2 focus:ring-blue-50"/></div><label htmlFor="category-status" className="text-[11px] text-slate-500">Status</label><select id="category-status" name="status" defaultValue={status} className="h-9 rounded-md border border-slate-200 bg-white px-2 text-[11px] text-slate-600 outline-none focus:border-blue-300"><option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></select><label htmlFor="category-order-by" className="text-[11px] text-slate-500">Order by</label><select id="category-order-by" name="sort" defaultValue={sort} className="h-9 rounded-md border border-slate-200 bg-white px-2 text-[11px] text-slate-600 outline-none focus:border-blue-300"><option value="newest">Newest</option><option value="oldest">Oldest</option><option value="name_asc">Name: A–Z</option><option value="name_desc">Name: Z–A</option></select><button className="h-9 rounded-md border border-slate-200 px-3 text-[11px] font-medium text-slate-600 hover:bg-slate-50">Apply</button></form><AddCategoryModal parentCategories={parentRows}/></div>}
      />
    </div>
  );
}
