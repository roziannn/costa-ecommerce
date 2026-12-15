import Link from "next/link";
import { and, asc, count, desc, eq, gte, ilike, lt, or } from "drizzle-orm";
import { ArrowDownUp, ArrowUpRight, CalendarDays, Package, Plus, Search } from "lucide-react";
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
  date?: string;
  created?: string;
  updated?: string;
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
  const sort = ["oldest", "name", "price_low", "price_high", "stock"].includes(params.sort ?? "")
    ? params.sort!
    : "newest";
  const selectedDate = /^\\d{4}-\\d{2}-\\d{2}$/.test(params.date ?? "") ? params.date! : "";

  const filters = [eq(products.storeId, store.id)];
  if (status) filters.push(eq(products.status, status));
  if (query) filters.push(or(ilike(products.name, `%${query}%`), ilike(products.slug, `%${query}%`))!);
  if (selectedDate) {
    const start = new Date(`${selectedDate}T00:00:00`);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    filters.push(gte(products.createdAt, start), lt(products.createdAt, end));
  }

  const orderBy = sort === "oldest"
    ? [asc(products.createdAt)]
    : sort === "name"
      ? [asc(products.name)]
      : sort === "price_low"
        ? [asc(productVariants.price)]
        : sort === "price_high"
          ? [desc(productVariants.price)]
          : sort === "stock"
            ? [desc(inventories.quantityOnHand)]
            : [desc(products.createdAt)];

  const [rows, [total]] = await Promise.all([
    db.select({
      id: products.id,
      name: products.name,
      status: products.status,
      createdAt: products.createdAt,
      sku: productVariants.sku,
      price: productVariants.price,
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
      .limit(100),
    db.select({ value: count() }).from(products).where(eq(products.storeId, store.id)),
  ]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Package size={19} />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">All Products</h1>
            <p className="mt-0.5 text-xs text-slate-500">{total.value.toLocaleString("id-ID")} products in your catalog</p>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <form action="/admin/products" method="get" className="flex min-w-0 flex-1 items-center gap-2">
            <div className="relative min-w-0 flex-1 sm:w-[290px] sm:flex-none">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                aria-label="Search products"
                name="q"
                defaultValue={query}
                placeholder="Search for product name or SKU..."
                className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-700 shadow-sm outline-none placeholder:text-slate-400 focus:border-blue-300 focus:ring-2 focus:ring-blue-50"
              />
            </div>
            <input type="hidden" name="status" value={status} />
            <input type="hidden" name="sort" value={sort} />
            <input type="hidden" name="date" value={selectedDate} />
            <button aria-label="Search" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 shadow-sm hover:bg-slate-50">
              <Search size={15} />
            </button>
          </form>

          <form action="/admin/products" method="get" className="flex items-center gap-2">
            <input type="hidden" name="q" value={query} />
            <input type="hidden" name="status" value={status} />
            <label className="relative">
              <span className="sr-only">Sort products</span>
              <ArrowDownUp size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <select name="sort" defaultValue={sort} onChange={undefined} className="h-10 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-9 pr-8 text-xs text-slate-600 shadow-sm outline-none hover:bg-slate-50 focus:border-blue-300 sm:w-[130px]">
                <option value="newest">Sort by</option>
                <option value="oldest">Oldest first</option>
                <option value="name">Name A–Z</option>
                <option value="price_low">Price: low to high</option>
                <option value="price_high">Price: high to low</option>
                <option value="stock">Stock: highest</option>
              </select>
            </label>
            <input type="hidden" name="date" value={selectedDate} />
            <button aria-label="Apply sorting" className="h-10 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-medium text-slate-600 shadow-sm hover:bg-slate-50">Apply</button>
          </form>

          <form action="/admin/products" method="get" className="flex items-center gap-2">
            <input type="hidden" name="q" value={query} />
            <input type="hidden" name="status" value={status} />
            <input type="hidden" name="sort" value={sort} />
            <label className="relative">
              <span className="sr-only">Filter by date added</span>
              <CalendarDays size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input type="date" name="date" defaultValue={selectedDate} className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-2 text-xs text-slate-600 shadow-sm outline-none focus:border-blue-300 sm:w-[145px]" />
            </label>
            <button aria-label="Apply date filter" className="h-10 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-medium text-slate-600 shadow-sm hover:bg-slate-50">Go</button>
          </form>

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
          <form action="/admin/products" method="get" className="flex items-center gap-2">
            <input type="hidden" name="q" value={query} />
            <input type="hidden" name="sort" value={sort} />
            <input type="hidden" name="date" value={selectedDate} />
            <label htmlFor="status-filter" className="text-[11px] text-slate-500">Status</label>
            <select id="status-filter" name="status" defaultValue={status} className="h-8 rounded-md border border-slate-200 bg-white px-2 text-[11px] text-slate-600 outline-none focus:border-blue-300">
              <option value="">All statuses</option>
              <option value="active">Normal / Active</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>
            <button className="h-8 rounded-md border border-slate-200 px-3 text-[11px] font-medium text-slate-600 hover:bg-slate-50">Apply</button>
          </form>
        </div>

        {rows.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-white text-[11px] font-semibold text-slate-600">
                  <th className="w-14 px-4 py-3.5">No.</th>
                  <th className="px-4 py-3.5">Product name <span className="ml-1 text-slate-400">⌄</span></th>
                  <th className="px-4 py-3.5">SKU <span className="ml-1 text-slate-400">⌄</span></th>
                  <th className="px-4 py-3.5">Category <span className="ml-1 text-slate-400">⌄</span></th>
                  <th className="px-4 py-3.5 text-right">Price <span className="ml-1 text-slate-400">⌄</span></th>
                  <th className="px-4 py-3.5 text-right">Stock <span className="ml-1 text-slate-400">⌄</span></th>
                  <th className="px-4 py-3.5">Status <span className="ml-1 text-slate-400">⌄</span></th>
                  <th className="px-4 py-3.5">Added date</th>
                  <th className="w-16 px-4 py-3.5"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((product, index) => (
                  <tr key={product.id} className="text-xs text-slate-600 transition-colors hover:bg-slate-50/70">
                    <td className="px-4 py-4 text-slate-400">{index + 1}</td>
                    <td className="px-4 py-4">
                      <div className="flex min-w-[190px] items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
                          <Package size={16} />
                        </div>
                        <span className="font-semibold text-slate-800">{product.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4 font-mono text-[11px] text-slate-500">{product.sku ?? "—"}</td>
                    <td className="px-4 py-4">{product.categoryName ?? "Uncategorized"}</td>
                    <td className="px-4 py-4 text-right font-medium tabular-nums text-slate-700">{money(product.price)}</td>
                    <td className="px-4 py-4 text-right tabular-nums">{Number(product.stock ?? 0).toLocaleString("id-ID")}</td>
                    <td className="px-4 py-4">
                      <span className={`inline-flex min-w-[66px] justify-center rounded-md px-2.5 py-1 text-[10px] font-semibold ${product.status === "active" ? "bg-emerald-50 text-emerald-700" : product.status === "draft" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-500"}`}>
                        {product.status === "active" ? "Normal" : product.status === "draft" ? "Draft" : "Archived"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-[11px] text-slate-500">
                      {new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", year: "numeric" }).format(product.createdAt)}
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
            <h2 className="mt-4 text-sm font-semibold text-slate-800">{query || status || selectedDate ? "No matching products" : "No products yet"}</h2>
            <p className="mt-1 text-xs text-slate-400">Products you add will appear in this table.</p>
            {!query && !status && !selectedDate && <Link href="/admin/products/new" className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"><Plus size={14}/> Add first product</Link>}
          </div>
        )}
        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-[11px] text-slate-500">
          <span>Showing {rows.length} of {total.value} products</span>
          <span>Maximum 100 rows</span>
        </div>
      </div>
    </div>
  );
}
