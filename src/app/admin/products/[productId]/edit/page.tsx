import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { and, eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";

import { db } from "@/db/client";
import { categories, inventories, productCategories, productVariants, products, stores } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";
import { updateProduct } from "../../actions";
import DiscountFields from "@/components/admin/discount-fields";

async function getStoreId() {
  const { userId } = await auth();
  if (userId) return (await requireStorePermission("products.manage")).store.id;
  const session = await getDemoAdminSession();
  if (!session) redirect("/admin-login");
  const [store] = await db.select({ id: stores.id }).from(stores)
    .where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  if (!store) throw new Error("Store not found.");
  return store.id;
}

const fieldClass = "mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-300 focus:ring-4 focus:ring-blue-50";
const labelClass = "text-xs font-semibold text-slate-700";

export default async function EditProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ productId: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const [{ productId }, query, storeId] = await Promise.all([params, searchParams, getStoreId()]);
  const [product] = await db.select().from(products)
    .where(and(eq(products.id, productId), eq(products.storeId, storeId))).limit(1);
  if (!product) notFound();

  const [[variant], [categoryLink], categoryRows] = await Promise.all([
    db.select({
      id: productVariants.id,
      sku: productVariants.sku,
      price: productVariants.price,
      compareAtPrice: productVariants.compareAtPrice,
    }).from(productVariants)
      .where(and(eq(productVariants.productId, product.id), eq(productVariants.storeId, storeId), eq(productVariants.isDefault, true)))
      .limit(1),
    db.select({ categoryId: productCategories.categoryId }).from(productCategories)
      .where(eq(productCategories.productId, product.id)).limit(1),
    db.select({ id: categories.id, name: categories.name }).from(categories)
      .where(and(eq(categories.storeId, storeId), eq(categories.isActive, true))).orderBy(categories.name),
  ]);

  const [inventory] = variant ? await db.select({ stock: inventories.quantityOnHand }).from(inventories)
    .where(and(eq(inventories.variantId, variant.id), eq(inventories.storeId, storeId))).limit(1) : [undefined];

  const errors: Record<string, string> = {
    validation: "Please check the required fields and enter valid values.",
    discount: "Enter a discount percentage between 1 and 99.",
    category: "Selected category is invalid.",
    duplicate: "SKU already exists. Please use a different SKU.",
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin/products" aria-label="Back to products" className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:bg-slate-50"><ArrowLeft size={17}/></Link>
        <div>
          <h1 className="text-[25px] font-semibold tracking-tight text-slate-950">Edit product</h1>
          <p className="mt-0.5 text-sm text-slate-500">Update product information, pricing, and stock.</p>
        </div>
      </div>
      {query.error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{errors[query.error] ?? "Unable to update product."}</div>}

      <form action={updateProduct} className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <input type="hidden" name="productId" value={product.id}/>
        <div className="space-y-5">
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-slate-900">General information</h2>
            <div className="mt-5 space-y-4">
              <div><label htmlFor="name" className={labelClass}>Product name *</label><input id="name" name="name" required minLength={2} maxLength={220} defaultValue={product.name} className={fieldClass}/></div>
              <div><label htmlFor="description" className={labelClass}>Description</label><textarea id="description" name="description" rows={5} maxLength={10000} defaultValue={product.description ?? ""} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-700 outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-50"/></div>
            </div>
          </section>
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-slate-900">Pricing</h2>
            <div className="mt-5 max-w-sm">
              <label htmlFor="price" className={labelClass}>Price (IDR) *</label>
              <input id="price" name="price" type="number" min="1" step="1" required defaultValue={variant?.price ?? ""} className={fieldClass}/>
            </div>
          </section>
          <DiscountFields
            defaultEnabled={Boolean(variant?.compareAtPrice && Number(variant.compareAtPrice) > Number(variant.price))}
            defaultPercent={variant?.compareAtPrice && Number(variant.compareAtPrice) > Number(variant.price) ? String(Math.round((1 - Number(variant.price) / Number(variant.compareAtPrice)) * 100)) : ""}
          />

          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-slate-900">Inventory</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div><label htmlFor="sku" className={labelClass}>SKU *</label><input id="sku" name="sku" required minLength={2} maxLength={100} defaultValue={variant?.sku ?? ""} className={fieldClass}/></div>
              <div><label htmlFor="stock" className={labelClass}>Stock *</label><input id="stock" name="stock" type="number" min="0" step="1" required defaultValue={Number(inventory?.stock ?? 0)} className={fieldClass}/></div>
            </div>
          </section>
        </div>
        <aside>
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5">
            <h2 className="text-sm font-semibold text-slate-900">Publish</h2>
            <div className="mt-4"><label htmlFor="status" className={labelClass}>Product status</label><select id="status" name="status" defaultValue={product.status} className={fieldClass}><option value="draft">Draft</option><option value="active">Active</option><option value="archived">Archived</option></select></div>
            <div className="mt-4"><label htmlFor="categoryId" className={labelClass}>Category</label><select id="categoryId" name="categoryId" defaultValue={categoryLink?.categoryId ?? ""} className={fieldClass}><option value="">Uncategorized</option>{categoryRows.map((category)=><option key={category.id} value={category.id}>{category.name}</option>)}</select></div>
            <div className="mt-5 flex flex-col gap-2">
              <button type="submit" className="h-11 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700">Save changes</button>
              <Link href="/admin/products" className="flex h-10 items-center justify-center rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50">Cancel</Link>
            </div>
          </section>
        </aside>
      </form>
    </div>
  );
}
