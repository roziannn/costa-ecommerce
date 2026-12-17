import Link from "next/link";
import { and, asc, count, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { ArrowUpRight, Plus, Search } from "lucide-react";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";

import { db } from "@/db/client";
import { categories, inventories, productCategories, productVariants, products, stores } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";
import AdminDataTable, { type AdminTableColumn } from "@/components/admin/admin-data-table";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

type SearchParams = Promise<{ q?: string; status?: string; sort?: string; created?: string; updated?: string; page?: string }>;

async function getStore() {
  const { userId } = await auth();
  if (userId) return (await requireStorePermission("products.read")).store;
  if (!(await getDemoAdminSession())) redirect("/admin-login");
  const [store] = await db.select({ id: stores.id, name: stores.name, slug: stores.slug }).from(stores)
    .where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  if (!store) throw new Error("Store not found.");
  return store;
}

const money = (value: string | null) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(value ?? 0));
const date = (value: Date) => new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", year: "numeric" }).format(value);

type ProductRow = {
  id: string; name: string; status: string; createdAt: Date; updatedAt: Date; sku: string | null;
  price: string | null; compareAtPrice: string | null; stock: string | null; categoryName: string | null;
};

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
    newest: [desc(products.createdAt)], oldest: [asc(products.createdAt)], name_asc: [asc(products.name)], name_desc: [desc(products.name)],
    price_asc: [asc(productVariants.price)], price_desc: [desc(productVariants.price)],
    stock_asc: [asc(inventories.quantityOnHand)], stock_desc: [desc(inventories.quantityOnHand)],
  }[sort];

  const [totalResult] = await db.select({ value: count() }).from(products)
    .leftJoin(productVariants, and(eq(productVariants.productId, products.id), eq(productVariants.isDefault, true))).where(and(...filters));
  const totalCount = totalResult.value;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const currentPage = Math.min(requestedPage, totalPages);
  const rows = await db.select({
    id: products.id, name: products.name, status: products.status, createdAt: products.createdAt, updatedAt: products.updatedAt,
    sku: productVariants.sku, price: productVariants.price, compareAtPrice: productVariants.compareAtPrice,
    stock: inventories.quantityOnHand, categoryName: categories.name,
  }).from(products)
    .leftJoin(productVariants, and(eq(productVariants.productId, products.id), eq(productVariants.isDefault, true)))
    .leftJoin(inventories, and(eq(inventories.variantId, productVariants.id), eq(inventories.storeId, store.id)))
    .leftJoin(productCategories, eq(productCategories.productId, products.id))
    .leftJoin(categories, and(eq(categories.id, productCategories.categoryId), eq(categories.storeId, store.id)))
    .where(and(...filters)).orderBy(...orderBy).limit(pageSize).offset((currentPage - 1) * pageSize);

  const columns: AdminTableColumn<ProductRow>[] = [
    { key: "name", header: "Product name", render: (row) => <span className="font-medium text-foreground">{row.name}</span> },
    { key: "sku", header: "SKU", render: (row) => row.sku ?? "—" },
    { key: "category", header: "Category", render: (row) => row.categoryName ?? "Uncategorized" },
    { key: "price", header: "Price", headerClassName: "px-4 py-3.5 text-right", cellClassName: "px-4 py-4 text-right font-semibold tabular-nums text-foreground", render: (row) => money(row.price) },
    { key: "discount", header: "Discount", headerClassName: "px-4 py-3.5 text-center", cellClassName: "px-4 py-4 text-center", render: (row) => row.compareAtPrice && Number(row.compareAtPrice) > Number(row.price) ? <Badge variant="destructive" className="border-0 text-[10px]">-{Math.round((1 - Number(row.price) / Number(row.compareAtPrice)) * 100)}%</Badge> : <span className="text-[10px] text-muted-foreground">—</span> },
    { key: "stock", header: "Stock", headerClassName: "px-4 py-3.5 text-right", cellClassName: "px-4 py-4 text-right tabular-nums", render: (row) => Number(row.stock ?? 0).toLocaleString("id-ID") },
    { key: "status", header: "Status", render: (row) => <Badge variant={row.status === "active" ? "success" : row.status === "draft" ? "warning" : "secondary"} className="min-w-[66px] justify-center">{row.status === "active" ? "Normal" : row.status === "draft" ? "Draft" : "Archived"}</Badge> },
    { key: "created", header: "Added date", cellClassName: "whitespace-nowrap px-4 py-4 text-[11px] text-muted-foreground", render: (row) => date(row.createdAt) },
    { key: "updated", header: "Updated at", cellClassName: "whitespace-nowrap px-4 py-4 text-[11px] text-muted-foreground", render: (row) => date(row.updatedAt) },
    { key: "actions", header: " ", headerClassName: "w-16 px-4 py-3.5", cellClassName: "px-4 py-4 text-right", render: (row) => <Link href={`/admin/products/${row.id}/edit`} aria-label={`Edit ${row.name}`} className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition hover:bg-stone-100 hover:text-stone-950"><ArrowUpRight size={15}/></Link> },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div><h1 className="text-xl font-semibold tracking-tight text-foreground">All Products</h1></div>
      </div>
      {(params.created || params.updated) && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-700">{params.created ? "Product created successfully." : "Product updated successfully."}</div>}
      <AdminDataTable
        rows={rows as ProductRow[]} columns={columns} page={currentPage} totalPages={totalPages} totalCount={totalCount}
        basePath="/admin/products" query={query} status={status} sort={sort} minWidth="1080px"
        emptyTitle={query || status ? "No matching products" : "No products yet"}
        emptyDescription="Products you add will appear in this table."
        emptyAction={!query && !status ? <Link href="/admin/products/new" className={buttonVariants({ size: "sm", className: "mt-5" })}><Plus size={14}/> Add first product</Link> : undefined}
        toolbar={
          <form action="/admin/products" method="get" className="flex w-full flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-[260px]">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input aria-label="Search products" name="q" defaultValue={query} placeholder="Search products..." className="h-9 w-full pl-9 text-[11px]" />
            </div>
            <label htmlFor="status-filter" className="text-[11px] text-muted-foreground">Status</label>
            <Select id="status-filter" name="status" defaultValue={status} className="h-9 w-full sm:w-auto">
              <option value="">All statuses</option>
              <option value="active">Normal / Active</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </Select>
            <label htmlFor="order-by-filter" className="text-[11px] text-muted-foreground">Order by</label>
            <Select id="order-by-filter" name="sort" defaultValue={sort} className="h-9 w-full sm:w-auto">
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="name_asc">Name: A–Z</option>
              <option value="name_desc">Name: Z–A</option>
              <option value="price_asc">Price: Low to high</option>
              <option value="price_desc">Price: High to low</option>
              <option value="stock_asc">Stock: Low to high</option>
              <option value="stock_desc">Stock: High to low</option>
            </Select>
            <Button type="submit" variant="outline" size="sm">Apply</Button>
          </form>
        }      />
              </div>
              <label htmlFor="status-filter" className="text-[11px] text-muted-foreground">Status</label>
              <Select id="status-filter" name="status" defaultValue={status} className="h-9 w-full sm:w-auto">
                <option value="">All statuses</option>
                <option value="active">Normal / Active</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </Select>
              <label htmlFor="order-by-filter" className="text-[11px] text-muted-foreground">Order by</label>
              <Select id="order-by-filter" name="sort" defaultValue={sort} className="h-9 w-full sm:w-auto">
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
                <option value="name_asc">Name: A–Z</option>
                <option value="name_desc">Name: Z–A</option>
                <option value="price_asc">Price: Low to high</option>
                <option value="price_desc">Price: High to low</option>
                <option value="stock_asc">Stock: Low to high</option>
                <option value="stock_desc">Stock: High to low</option>
              </Select>
              <Button type="submit" variant="outline" size="sm">Apply</Button>
            </form>
            <Link
              href="/admin/products/new"
              className={buttonVariants({ size: "sm", className: "h-9 self-start sm:self-auto" })}
            >
              <Plus size={15} /> Add product
            </Link>
          </div>
        }
      />
    </div>
  );
}
