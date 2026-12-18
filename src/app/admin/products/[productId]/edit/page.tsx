import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { and, eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";

import { db } from "@/db/client";
import { categories, inventories, productCategories, productDiscounts, productImages, productVariants, products, stores } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";
import { updateProduct } from "../../actions";
import DiscountFields from "@/components/admin/discount-fields";
import ProductImageManager from "@/components/admin/product-image-manager";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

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

const fieldClass = "mt-2 h-10 rounded-md";
const labelClass = "text-sm font-medium";

export default async function EditProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ productId: string }>;
  searchParams: Promise<{ error?: string; created?: string }>;
}) {
  const [{ productId }, query, storeId] = await Promise.all([params, searchParams, getStoreId()]);
  const [product] = await db.select().from(products)
    .where(and(eq(products.id, productId), eq(products.storeId, storeId))).limit(1);
  if (!product) notFound();

  const [[variant], [categoryLink], [discountRow], categoryRows] = await Promise.all([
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
    db.select({ discountPercent: productDiscounts.discountPercent, isActive: productDiscounts.isActive }).from(productDiscounts)
      .where(and(eq(productDiscounts.productId, product.id), eq(productDiscounts.storeId, storeId))).limit(1),
    db.select({ id: categories.id, name: categories.name }).from(categories)
      .where(and(eq(categories.storeId, storeId), eq(categories.isActive, true))).orderBy(categories.name),
  ]);

  const imageRows = await db.select({ id: productImages.id, url: productImages.url, altText: productImages.altText, sortOrder: productImages.sortOrder }).from(productImages)
    .where(and(eq(productImages.productId, product.id), eq(productImages.storeId, storeId))).orderBy(productImages.sortOrder);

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
        <Link href="/admin/products" aria-label="Back to products" className={buttonVariants({ variant: "outline", size: "icon", className: "text-muted-foreground" })}><ArrowLeft size={17}/></Link>
        <div>
          <h1 className="text-[25px] font-semibold tracking-tight text-foreground">Edit product</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">Update product information, pricing, and stock.</p>
        </div>
      </div>
      {query.created && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Produk berhasil dibuat. Sekarang tambahkan thumbnail dan foto gallery produk.</div>}
      {query.error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{errors[query.error] ?? "Unable to update product."}</div>}

      <form action={updateProduct} className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <input type="hidden" name="productId" value={product.id}/>
        <div className="space-y-5">
          <Card className="rounded-lg border border-border bg-card text-card-foreground p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-foreground">General information</h2>
            <div className="mt-5 space-y-4">
              <div><Label htmlFor="name" className={labelClass}>Product name *</Label><Input id="name" name="name" required minLength={2} maxLength={220} defaultValue={product.name} className={fieldClass}/></div>
              <div><Label htmlFor="description" className={labelClass}>Description</Label><Textarea id="description" name="description" rows={5} maxLength={10000} defaultValue={product.description ?? ""} className="mt-2 min-h-28"/></div>
            </div>
          </Card>
          <Card className="rounded-lg border border-border bg-card text-card-foreground p-4">
            <ProductImageManager productId={product.id} initialImages={imageRows} publicBaseUrl={process.env.TIGRIS_PUBLIC_BASE_URL ?? ""}/>
          </Card>
          <Card className="rounded-lg border border-border bg-card text-card-foreground p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-foreground">Pricing</h2>
            <div className="mt-5 max-w-sm">
              <Label htmlFor="price" className={labelClass}>Price (IDR) *</Label>
              <Input id="price" name="price" type="number" min="1" step="1" required defaultValue={variant?.price ?? ""} className={fieldClass}/>
            </div>
          </Card>
          <DiscountFields
            defaultEnabled={Boolean(discountRow?.isActive)}
            defaultPercent={discountRow?.discountPercent ?? ""}
          />

          <Card className="rounded-lg border border-border bg-card text-card-foreground p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-foreground">Inventory</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div><Label htmlFor="weightGram" className={labelClass}>Product weight (gram) *</Label><Input id="weightGram" name="weightGram" type="number" min="1" max="50000" step="1" required defaultValue={Number(product.weightGram ?? 1000)} className={fieldClass}/></div>
              <div><Label htmlFor="sku" className={labelClass}>SKU *</Label><Input id="sku" name="sku" required minLength={2} maxLength={100} defaultValue={variant?.sku ?? ""} className={fieldClass}/></div>
              <div><Label htmlFor="stock" className={labelClass}>Stock *</Label><Input id="stock" name="stock" type="number" min="0" step="1" required defaultValue={Number(inventory?.stock ?? 0)} className={fieldClass}/></div>
            </div>
          </Card>
        </div>
        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <Card className="rounded-lg border border-border bg-card text-card-foreground p-5">
            <h2 className="text-sm font-semibold text-foreground">Publish</h2>
            <div className="mt-4"><Label htmlFor="status" className={labelClass}>Product status</Label><Select id="status" name="status" defaultValue={product.status} className={fieldClass}><option value="draft">Draft</option><option value="active">Active</option><option value="archived">Archived</option></Select></div>
            <div className="mt-4"><Label htmlFor="categoryId" className={labelClass}>Category</Label><Select id="categoryId" name="categoryId" defaultValue={categoryLink?.categoryId ?? ""} className={fieldClass}><option value="">Uncategorized</option>{categoryRows.map((category)=><option key={category.id} value={category.id}>{category.name}</option>)}</Select></div>
            <div className="mt-5 flex flex-col gap-2">
              <Button type="submit" className="w-full">Save changes</Button>
              <Link href="/admin/products" className={buttonVariants({ variant: "outline", className: "w-full text-muted-foreground" })}>Cancel</Link>
            </div>
          </Card>
        </aside>
      </form>
    </div>
  );
}
