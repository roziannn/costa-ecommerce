import Link from "next/link";
import { and, asc, count, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { ArrowUpRight, ChevronDown, Package, Plus, Search } from "lucide-react";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";

import { db } from "@/db/client";
import {
  categories,
  inventories,
  productCategories,
  productVariants,
  products,
  stores,
} from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";

type SearchParams = Promise<{
  q?: string;
  status?: string;
  sort?: string;
  created?: string;
  updated?: string;
  page?: string;
}>;

async function getStore() {
  const { userId } = await auth();
  if (userId) {
    const context = await requireStorePermission("products.read");
    return context.store;
  }

  const demoSession = await getDemoAdminSession();
  if (!demoSession) redirect("/admin-login");

  const [store] = await db.select({ id: stores.id, name: stores.name, slug: stores.slug })
    .from(stores).where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  if (!store) throw new Error("Store not found.");
  return store;
}

const money = (value: string | null) => new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
}).format(Number(value ?? 0));

export default async function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const store = await getStore();
  const query = params.q?.trim() ?? "";
  const status = ["draft", "active", "archived"].includes(params.status ?? "") ? params.status! : "";
  const sort = ["newest", "oldest", "name_asc", "name_desc", "price_asc", "price_desc", "stock_asc", "stock_desc"].includes(params.sort ?? "") ? params.sort! : "newest";
  const pageSize = 10;
  const requestedPage = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);

  const filters = [eq(products.storeId, store.id)];
  if (status) filters.push(eq(products.status, status));
  if (query) filters.push(or(ilike(products.name, `%${query}%`), ilike(products.slug, `%${query}%`), ilike(productVariants.sku, `%${query}%`))!);

  const orderBy: SQL[] = {
    newest: [desc(products.createdAt)],
    oldest: [asc(products.createdAt)],
    name_asc: [asc(products.name)],
    name_desc: [desc(products.name)],
    price_asc: [asc(productVariants.price)],
    price_desc: [desc(productVariants.price)],
    stock_asc: [asc(inventories.quantityOnHand)],
    stock_desc: [desc(inventories.quantityOnHand)],
  }[sort];

  const [totalResult] = await db.select({ value: count() })
    .from(products)
    .leftJoin(productVariants, and(eq(productVariants.productId, products.id), eq(productVariants.isDefault, true)))
    .where(and(...filters));
  const totalCount = totalResult.value;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const currentPage = Math.min(requestedPage, totalPages);
  const rows = await db.select({
    id: products.id,
    name: products.name,
    status: products.status,
    createdAt: products.createdAt,
    updatedAt: products.updatedAt,
    sku: productVariants.sku,
    price: productVariants.price,
    compareAtPrice: productVariants.compareAtPrice,
    stock: inventories.quantityOnHand,
    categoryName: categories.name,
  })
    .from(products)
    .leftJoin(productVariants, and(eq(productVariants.productId, products.id), eq(productVariants.isDefault, true)))
    .leftJoin(inventories, and(eq(inventories.variantId, productVariants.id), eq(inventories.storeId, store.id)))
    .leftJoin(productCategories, eq(productCategories.productId, products.id))
    .leftJoin(categories, and(eq(categories.id, productCategories.categoryId), eq(categories.storeId, store.id)))
    .where(and(...filters))
    .orderBy(...orderBy)
    .limit(pageSize)
    .offset((currentPage - 1) * pageSize);

  const pageHref = (targetPage: number) => {
    const search = new URLSearchParams();
    if (query) search.set("q", query);
    if (status) search.set("status", status);
    if (sort !== "newest") search.set("sort", sort);
    search.set("page", String(targetPage));
    return "/admin/products?" + search.toString();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">All Products</h1>
            <p className="mt-0.5 text-xs text-slate-500">{totalCount.toLocaleString("id-ID")} products in your catalog</p>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Link href="/admin/products/new" className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-blue-600 px-3.5 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700">
            <Plus size={15} /> Add product
          </Link>
        </div>
      </div>

      {(params.created || params.updated) && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-700">
          {params.created ? "Product created successfully." : "Product updated successfully."}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-2 border-b border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            Product list
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">{rows.length} shown</span>
          </div>
          <form action="/admin/products" method="get" className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-[260px]">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                aria-label="Search products"
                name="q"
                defaultValue={query}
                placeholder="Search products..."
                className="h-9 w-full rounded-md border border-slate-200 bg-white pl-9 pr-3 text-[11px] text-slate-700 outline-none placeholder:text-slate-400 focus:border-blue-300 focus:ring-2 focus:ring-blue-50"
              />
            </div>
            <label htmlFor="status-filter" className="text-[11px] text-slate-500">Status</label>
            <select id="status-filter" name="status" defaultValue={status} className="h-9 rounded-md border border-slate-200 bg-white px-2 text-[11px] text-slate-600 outline-none focus:border-blue-300">
              <option value="">All statuses</option>
              <option value="active">Normal / Active</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>
            <label htmlFor="order-by-filter" className="text-[11px] text-slate-500">Order by</label>
            <select id="order-by-filter" name="sort" defaultValue={sort} className="h-9 rounded-md border border-slate-200 bg-white px-2 text-[11px] text-slate-600 outline-none focus:border-blue-300">
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="name_asc">Name: A–Z</option>
              <option value="name_desc">Name: Z–A</option>
              <option value="price_asc">Price: Low to high</option>
              <option value="price_desc">Price: High to low</option>
              <option value="stock_asc">Stock: Low to high</option>
              <option value="stock_desc">Stock: High to low</option>
            </select>
            <button className="h-9 rounded-md border border-slate-200 px-3 text-[11px] font-medium text-slate-600 hover:bg-slate-50">Apply</button>
          </form>
        </div>

        {rows.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1080px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-white text-[11px] font-semibold text-slate-600">
                  <th className="w-14 px-4 py-3.5">No.</th>
                  <th className="px-4 py-3.5">Product name <ChevronDown size={13} strokeWidth={1.8} className="ml-1 inline-block align-middle text-slate-400" /></th>
                  <th className="px-4 py-3.5">SKU <ChevronDown size={13} strokeWidth={1.8} className="ml-1 inline-block align-middle text-slate-400" /></th>
                  <th className="px-4 py-3.5">Category <ChevronDown size={13} strokeWidth={1.8} className="ml-1 inline-block align-middle text-slate-400" /></th>
                  <th className="px-4 py-3.5 text-right">Price <ChevronDown size={13} strokeWidth={1.8} className="ml-1 inline-block align-middle text-slate-400" /></th>
                  <th className="px-4 py-3.5 text-center">Discount <ChevronDown size={13} strokeWidth={1.8} className="ml-1 inline-block align-middle text-slate-400" /></th>
                  <th className="px-4 py-3.5 text-right">Stock <ChevronDown size={13} strokeWidth={1.8} className="ml-1 inline-block align-middle text-slate-400" /></th>
                  <th className="px-4 py-3.5">Status <ChevronDown size={13} strokeWidth={1.8} className="ml-1 inline-block align-middle text-slate-400" /></th>
                  <th className="px-4 py-3.5">Added date <ChevronDown size={13} strokeWidth={1.8} className="ml-1 inline-block align-middle text-slate-400" /></th>
                  <th className="px-4 py-3.5">Updated at <ChevronDown size={13} strokeWidth={1.8} className="ml-1 inline-block align-middle text-slate-400" /></th>
                  <th className="w-16 px-4 py-3.5"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((product, index) => (
                  <tr key={product.id} className="text-xs text-slate-600 transition-colors hover:bg-slate-50/70">
                    <td className="px-4 py-4 text-slate-400">{(currentPage - 1) * pageSize + index + 1}</td>
                    <td className="px-4 py-4">
                      <div className="min-w-[190px]">
                        <span className="font-semibold text-slate-800">{product.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-600">{product.sku ?? "—"}</td>
                    <td className="px-4 py-4">{product.categoryName ?? "Uncategorized"}</td>
                    <td className="px-4 py-4 text-right font-semibold tabular-nums text-slate-800">{money(product.price)}</td>
                    <td className="px-4 py-4 text-center">
                      {product.compareAtPrice && Number(product.compareAtPrice) > Number(product.price) ? (
                        <span className="inline-flex rounded-md bg-rose-50 px-2 py-1 text-[10px] font-semibold text-rose-600">
                          -{Math.round((1 - Number(product.price) / Number(product.compareAtPrice)) * 100)}%
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-4 text-right tabular-nums">{Number(product.stock ?? 0).toLocaleString("id-ID")}</td>
                    <td className="px-4 py-4">
                      <span className={`inline-flex min-w-[66px] justify-center rounded-md px-2.5 py-1 text-[10px] font-semibold ${product.status === "active" ? "bg-emerald-50 text-emerald-700" : product.status === "draft" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-500"}`}>
                        {product.status === "active" ? "Normal" : product.status === "draft" ? "Draft" : "Archived"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-[11px] text-slate-500">
                      {new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", year: "numeric" }).format(product.createdAt)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-[11px] text-slate-500">
                      {new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", year: "numeric" }).format(product.updatedAt)}
                    </td>
                    <td className="px-4 py-4 text-right">
                      <Link href={`/admin/products/${product.id}/edit`} aria-label={`Edit ${product.name}`} className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition hover:bg-blue-50 hover:text-blue-600">
                        <ArrowUpRight size={15} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-6 py-16 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500"><Package size={21} /></div>
            <h2 className="mt-4 text-sm font-semibold text-slate-800">{query || status ? "No matching products" : "No products yet"}</h2>
            <p className="mt-1 text-xs text-slate-400">Products you add will appear in this table.</p>
            {!query && !status && <Link href="/admin/products/new" className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"><Plus size={14}/> Add first product</Link>}
          </div>
        )}
        <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-[11px] text-slate-500">
            Showing {totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, totalCount)} of {totalCount} products
          </span>
          <div className="flex items-center justify-end gap-1.5">
            <Link href={pageHref(Math.max(1, currentPage - 1))} aria-disabled={currentPage === 1} tabIndex={currentPage === 1 ? -1 : 0} className={currentPage === 1 ? "pointer-events-none inline-flex h-8 items-center gap-1 rounded-md border border-slate-100 px-2.5 text-[11px] font-medium text-slate-300" : "inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 px-2.5 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50"}>
              <ChevronDown size={13} className="rotate-90" /> Previous
            </Link>
            <span className="px-2 text-[11px] tabular-nums text-slate-500">{currentPage} / {totalPages}</span>
            <Link href={pageHref(Math.min(totalPages, currentPage + 1))} aria-disabled={currentPage === totalPages} tabIndex={currentPage === totalPages ? -1 : 0} className={currentPage === totalPages ? "pointer-events-none inline-flex h-8 items-center gap-1 rounded-md border border-slate-100 px-2.5 text-[11px] font-medium text-slate-300" : "inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 px-2.5 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50"}>
              Next <ChevronDown size={13} className="-rotate-90" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
