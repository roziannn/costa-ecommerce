import Link from "next/link";
import { ArrowLeft, ImagePlus } from "lucide-react";
import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";

import { db } from "@/db/client";
import { categories, stores } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";
import { createProduct } from "../actions";

type SearchParams = Promise<{ error?: string }>;

async function getStoreId() {
  const { userId } = await auth();
  if (userId) {
    const context = await requireStorePermission("products.manage");
    return context.store.id;
  }
  const demoSession = await getDemoAdminSession();
  if (!demoSession) redirect("/admin-login");
  const [store] = await db.select({ id: stores.id }).from(stores)
    .where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  if (!store) throw new Error("Store not found.");
  return store.id;
}

const fieldClass = "mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-300 focus:ring-4 focus:ring-blue-50";
const labelClass = "text-xs font-semibold text-slate-700";

export default async function NewProductPage({ searchParams }: { searchParams: SearchParams }) {
  const [storeId, params] = await Promise.all([getStoreId(), searchParams]);
  const categoryRows = await db.select({ id: categories.id, name: categories.name }).from(categories)
    .where(and(eq(categories.storeId, storeId), eq(categories.isActive, true))).orderBy(categories.name);

  const errors: Record<string, string> = {
    validation: "Please check the required fields and enter valid values.",
    compare: "Compare-at price must be higher than the selling price.",
    category: "Selected category is invalid.",
    duplicate: "SKU already exists. Please use a different SKU.",
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin/products" aria-label="Back to products" className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:bg-slate-50"><ArrowLeft size={17}/></Link>
        <div>
          <h1 className="text-[25px] font-semibold tracking-tight text-slate-950">Add product</h1>
          <p className="mt-0.5 text-sm text-slate-500">Create a product in your store catalog.</p>
        </div>
      </div>

      {params.error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{errors[params.error] ?? "Unable to create product."}</div>}

      <form action={createProduct} className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-5">
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-slate-900">General information</h2>
            <p className="mt-1 text-xs text-slate-400">Basic information customers will see about this product.</p>
            <div className="mt-5 space-y-4">
              <div>
                <label htmlFor="name" className={labelClass}>Product name <span className="text-rose-500">*</span></label>
                <input id="name" name="name" required minLength={2} maxLength={220} placeholder="e.g. Wireless Headphones" className={fieldClass}/>
              </div>
              <div>
                <label htmlFor="description" className={labelClass}>Description</label>
                <textarea id="description" name="description" rows={5} maxLength={10000} placeholder="Describe your product..." className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-700 outline-none placeholder:text-slate-400 focus:border-blue-300 focus:ring-4 focus:ring-blue-50"/>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-slate-900">Pricing</h2>
            <p className="mt-1 text-xs text-slate-400">Set the selling price and optional original price.</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="price" className={labelClass}>Selling price (IDR) <span className="text-rose-500">*</span></label>
                <input id="price" name="price" type="number" min="1" step="1" required placeholder="399000" className={fieldClass}/>
              </div>
              <div>
                <label htmlFor="compareAtPrice" className={labelClass}>Compare-at price (IDR)</label>
                <input id="compareAtPrice" name="compareAtPrice" type="number" min="1" step="1" placeholder="499000" className={fieldClass}/>
                <p className="mt-1.5 text-[11px] text-slate-400">Must be higher than selling price.</p>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-slate-900">Inventory</h2>
            <p className="mt-1 text-xs text-slate-400">The first version creates one default variant for this product.</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="sku" className={labelClass}>SKU <span className="text-rose-500">*</span></label>
                <input id="sku" name="sku" required minLength={2} maxLength={100} placeholder="COSTA-PRODUCT-001" className={fieldClass}/>
              </div>
              <div>
                <label htmlFor="stock" className={labelClass}>Initial stock <span className="text-rose-500">*</span></label>
                <input id="stock" name="stock" type="number" min="0" step="1" required defaultValue="0" className={fieldClass}/>
              </div>
            </div>
          </section>
        </div>

        <aside className="space-y-5">
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5">
            <h2 className="text-sm font-semibold text-slate-900">Publish</h2>
            <div className="mt-4">
              <label htmlFor="status" className={labelClass}>Product status</label>
              <select id="status" name="status" defaultValue="draft" className={fieldClass}>
                <option value="draft">Draft</option>
                <option value="active">Active</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <div className="mt-4">
              <label htmlFor="categoryId" className={labelClass}>Category</label>
              <select id="categoryId" name="categoryId" defaultValue="" className={fieldClass}>
                <option value="">Uncategorized</option>
                {categoryRows.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </div>
            <div className="mt-5 flex flex-col gap-2">
              <button type="submit" className="h-11 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-700">Save product</button>
              <Link href="/admin/products" className="flex h-10 items-center justify-center rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50">Cancel</Link>
            </div>
          </section>

          <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-500"><ImagePlus size={19}/></div>
            <h2 className="mt-3 text-sm font-semibold text-slate-800">Product images</h2>
            <p className="mt-1 text-xs leading-5 text-slate-400">Image upload will be added in the next product-management iteration.</p>
          </section>
        </aside>
      </form>
    </div>
  );
}
