import Link from "next/link";
import { and, count, desc, eq, ilike, or } from "drizzle-orm";
import { ArrowUpRight, Package, Plus, Search, SlidersHorizontal } from "lucide-react";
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

type SearchParams = Promise<{ q?: string; status?: string; created?: string }>;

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
  style: "currency", currency: "IDR", maximumFractionDigits: 0,
}).format(Number(value ?? 0));

export default async function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const store = await getStore();
  const query = params.q?.trim() ?? "";
  const status = ["draft", "active", "archived"].includes(params.status ?? "") ? params.status : "";

  const filters = [eq(products.storeId, store.id)];
  if (status) filters.push(eq(products.status, status!));
  if (query) filters.push(or(ilike(products.name, `%${query}%`), ilike(products.slug, `%${query}%`))!);

  const [rows, [total], [activeCount], categoryRows] = await Promise.all([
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
      .orderBy(desc(products.createdAt))
      .limit(100),
    db.select({ value: count() }).from(products).where(eq(products.storeId, store.id)),
    db.select({ value: count() }).from(products).where(and(eq(products.storeId, store.id), eq(products.status, "active"))),
    db.select({ id: categories.id, name: categories.name }).from(categories)
      .where(and(eq(categories.storeId, store.id), eq(categories.isActive, true))).orderBy(categories.name),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-[26px] font-semibold tracking-tight text-slate-950">Products</h1>
          <p className="mt-1 text-sm text-slate-500">Manage your catalog, pricing, and stock.</p>
        </div>
        <Link href="/admin/products/new" className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700">
          <Plus size={16} /> Add product
        </Link>
      </div>

      {params.created && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          Product created successfully.
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "All products", value: total.value },
          { label: "Active products", value: activeCount.value },
          { label: "Categories", value: categoryRows.length },
        ].map((item) => (
          <section key={item.label} className="rounded-2xl border border-slate-200/80 bg-white p-5">
            <p className="text-xs font-medium text-slate-500">{item.label}</p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">{item.value.toLocaleString("id-ID")}</p>
          </section>
        ))}
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <form className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center" action="/admin/products" method="get">
            <div className="relative w-full max-w-sm">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input name="q" defaultValue={query} placeholder="Search products..." className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-50" />
            </div>
            <div className="relative">
              <SlidersHorizontal size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <select name="status" defaultValue={status} className="h-10 rounded-xl border border-slate-200 bg-white pl-9 pr-8 text-xs text-slate-600 outline-none focus:border-blue-300">
                <option value="">All status</option>
                <option value="active">Active</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <button className="h-10 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50">Filter</button>
          </form>
          <p className="text-xs text-slate-400">Showing {rows.length} of {total.value} products</p>
        </div>

        {rows.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead className="bg-slate-50/80">
                <tr className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="px-5 py-3">Product</th>
                  <th className="px-5 py-3">SKU</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3 text-right">Price</th>
                  <th className="px-5 py-3 text-right">Stock</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((product) => (
                  <tr key={product.id} className="text-xs text-slate-600 transition hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-400"><Package size={18} /></div>
                        <div>
                          <p className="font-semibold text-slate-800">{product.name}</p>
                          <p className="mt-1 text-[10px] text-slate-400">Added {new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(product.createdAt)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 font-mono text-[11px]">{product.sku ?? "—"}</td>
                    <td className="px-5 py-4">{product.categoryName ?? "Uncategorized"}</td>
                    <td className="px-5 py-4 text-right font-medium text-slate-800">{money(product.price)}</td>
                    <td className="px-5 py-4 text-right">{Number(product.stock ?? 0).toLocaleString("id-ID")}</td>
                    <td className="px-5 py-4">
                      <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold capitalize ${product.status === "active" ? "bg-emerald-50 text-emerald-700" : product.status === "draft" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-500"}`}>{product.status}</span>
                    </td>
                    <td className="px-5 py-4 text-right"><Link href={`/admin/products/${product.id}/edit`} className="font-semibold text-blue-600 hover:text-blue-700">Edit <ArrowUpRight size={12} className="inline" /></Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-6 py-16 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600"><Package size={22} /></div>
            <h2 className="mt-4 text-sm font-semibold text-slate-800">{query || status ? "No matching products" : "Your catalog is empty"}</h2>
            <p className="mt-1 text-xs text-slate-400">Add your first product to start building your catalog.</p>
            {!query && !status && <Link href="/admin/products/new" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"><Plus size={14}/> Add first product</Link>}
          </div>
        )}
      </section>
    </div>
  );
}
