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
import DiscountFields from "@/components/admin/discount-fields";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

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

const fieldClass = "mt-2 h-10 rounded-md";
const labelClass = "text-sm font-medium";

export default async function NewProductPage({ searchParams }: { searchParams: SearchParams }) {
  const [storeId, params] = await Promise.all([getStoreId(), searchParams]);
  const categoryRows = await db.select({ id: categories.id, name: categories.name }).from(categories)
    .where(and(eq(categories.storeId, storeId), eq(categories.isActive, true))).orderBy(categories.name);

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
          <h1 className="text-[25px] font-semibold tracking-tight text-foreground">Add product</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">Create a product in your store catalog.</p>
        </div>
      </div>

      {params.error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{errors[params.error] ?? "Unable to create product."}</div>}

      <form action={createProduct} className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-5">
          <Card className="rounded-lg border border-border bg-card text-card-foreground p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-foreground">General information</h2>
            <p className="mt-1 text-xs text-muted-foreground">Basic information customers will see about this product.</p>
            <div className="mt-5 space-y-4">
              <div>
                <Label htmlFor="name" className={labelClass}>Product name <span className="text-rose-500">*</span></Label>
                <Input id="name" name="name" required minLength={2} maxLength={220} placeholder="e.g. Wireless Headphones" className={fieldClass}/>
              </div>
              <div>
                <Label htmlFor="description" className={labelClass}>Description</Label>
                <Textarea id="description" name="description" rows={5} maxLength={10000} placeholder="Describe your product..." className="mt-2 min-h-28"/>
              </div>
            </div>
          </Card>

          <Card className="rounded-lg border border-dashed p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted text-muted-foreground"><ImagePlus size={19}/></div>
            <h2 className="mt-3 text-sm font-semibold text-foreground">Thumbnail utama &amp; gallery produk</h2>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">Simpan produk terlebih dahulu. Setelah itu, bagian upload thumbnail dan gallery tersedia tepat di bawah General information pada halaman edit.</p>
          </Card>

          <Card className="rounded-lg border border-border bg-card text-card-foreground p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-foreground">Pricing</h2>
            <p className="mt-1 text-xs text-muted-foreground">Set the current product price.</p>
            <div className="mt-5 max-w-sm">
              <Label htmlFor="price" className={labelClass}>Price (IDR) <span className="text-rose-500">*</span></Label>
              <Input id="price" name="price" type="number" min="1" step="1" required placeholder="399000" className={fieldClass}/>
            </div>
          </Card>

          <DiscountFields />

          <Card className="rounded-lg border border-border bg-card text-card-foreground p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-foreground">Shipping weight</h2>
            <p className="mt-1 text-xs text-muted-foreground">Berat satu produk untuk perhitungan ongkos kirim.</p>
            <div className="mt-5 max-w-sm">
              <Label htmlFor="weightGram" className={labelClass}>Product weight (gram) <span className="text-rose-500">*</span></Label>
              <Input id="weightGram" name="weightGram" type="number" min="1" max="50000" step="1" required defaultValue="1000" className={fieldClass}/>
            </div>
          </Card>

          <Card className="rounded-lg border border-border bg-card text-card-foreground p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-foreground">Inventory</h2>
            <p className="mt-1 text-xs text-muted-foreground">The first version creates one default variant for this product.</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="sku" className={labelClass}>SKU <span className="text-rose-500">*</span></Label>
                <Input id="sku" name="sku" required minLength={2} maxLength={100} placeholder="COSTA-PRODUCT-001" className={fieldClass}/>
              </div>
              <div>
                <Label htmlFor="stock" className={labelClass}>Initial stock <span className="text-rose-500">*</span></Label>
                <Input id="stock" name="stock" type="number" min="0" step="1" required defaultValue="0" className={fieldClass}/>
              </div>
            </div>
          </Card>
        </div>

        <aside className="space-y-5">
          <Card className="rounded-lg border border-border bg-card text-card-foreground p-5">
            <h2 className="text-sm font-semibold text-foreground">Publish</h2>
            <div className="mt-4">
              <Label htmlFor="status" className={labelClass}>Product status</Label>
              <Select id="status" name="status" defaultValue="draft" className={fieldClass}>
                <option value="draft">Draft</option>
                <option value="active">Active</option>
                <option value="archived">Archived</option>
              </Select>
            </div>
            <div className="mt-4">
              <Label htmlFor="categoryId" className={labelClass}>Category</Label>
              <Select id="categoryId" name="categoryId" defaultValue="" className={fieldClass}>
                <option value="">Uncategorized</option>
                {categoryRows.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </Select>
            </div>
            <div className="mt-5 flex flex-col gap-2">
              <Button type="submit" className="w-full">Save product</Button>
              <Link href="/admin/products" className={buttonVariants({ variant: "outline", className: "w-full text-muted-foreground" })}>Cancel</Link>
            </div>
          </Card>

        </aside>
      </form>
    </div>
  );
}
