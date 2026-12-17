import Link from "next/link";
import { and, asc, count, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { Plus } from "lucide-react";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";

import { db } from "@/db/client";
import { categories, inventories, productCategories, productDiscounts, productVariants, products, stores } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";
import AdminDataTable, { type AdminTableColumn } from "@/components/admin/admin-data-table";
import ProductFilters from "@/components/admin/product-filters";
import { buttonVariants } from "@/components/ui/button";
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
  price: string | null; discountPercent: string | null; discountedPrice: string | null; stock: string | null; categoryName: string | null;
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
  }[sort] ?? [desc(products.createdAt)];

  const [totalResult] = await db.select({ value: count() }).from(products)
    .leftJoin(productVariants, and(eq(productVariants.productId, products.id), eq(productVariants.isDefault, true))).where(and(...filters));
  const totalCount = totalResult.value;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const currentPage = Math.min(requestedPage, totalPages);
  const rows = await db.select({
    id: products.id, name: products.name, status: products.status, createdAt: products.createdAt, updatedAt: products.updatedAt,
    sku: productVariants.sku, price: productVariants.price, discountPercent: productDiscounts.discountPercent,
    discountedPrice: sql<string | null>`CASE WHEN ${productDiscounts.isActive} = true THEN ROUND(${productVariants.price} * (1 - ${productDiscounts.discountPercent} / 100), 0)::text ELSE NULL END`,
    stock: inventories.quantityOnHand, categoryName: categories.name,
  }).from(products)
    .leftJoin(productVariants, and(eq(productVariants.productId, products.id), eq(productVariants.isDefault, true)))
    .leftJoin(productDiscounts, and(eq(productDiscounts.productId, products.id), eq(productDiscounts.storeId, store.id), eq(productDiscounts.isActive, true)))
    .leftJoin(inventories, and(eq(inventories.variantId, productVariants.id), eq(inventories.storeId, store.id)))
    .leftJoin(productCategories, eq(productCategories.productId, products.id))
    .leftJoin(categories, and(eq(categories.id, productCategories.categoryId), eq(categories.storeId, store.id)))
    .where(and(...filters)).orderBy(...orderBy).limit(pageSize).offset((currentPage - 1) * pageSize);

  const columns: AdminTableColumn<ProductRow>[] = [
    { key: "name", header: "Product name", render: (row) => <Link href={`/admin/products/${row.id}/edit`} className="font-medium text-foreground transition-colors hover:text-primary hover:underline hover:underline-offset-4">{row.name}</Link> },
    { key: "sku", header: "SKU", render: (row) => row.sku ?? "—" },
    { key: "category", header: "Category", render: (row) => row.categoryName ?? "Uncategorized" },
    { key: "price", header: "Price", headerClassName: "px-4 py-3.5 text-right", cellClassName: "px-4 py-3.5 text-right font-semibold tabular-nums text-foreground", render: (row) => money(row.price) },
    { key: "discount", header: "Discount", headerClassName: "px-4 py-3.5 text-center", cellClassName: "px-4 py-4 text-center", render: (row) => row.discountPercent ? <Badge variant="destructive" className="border-0 text-[10px]">-{Math.round(Number(row.discountPercent))}%</Badge> : <span className="text-xs text-muted-foreground">—</span> },
    { key: "discountedPrice", header: "Discounted Price", headerClassName: "px-4 py-3.5 text-right", cellClassName: "px-4 py-3.5 text-right font-semibold tabular-nums text-foreground", render: (row) => row.discountedPrice ? money(row.discountedPrice) : <span className="text-xs font-normal text-muted-foreground">—</span> },
    { key: "stock", header: "Stock", headerClassName: "px-4 py-3.5 text-right", cellClassName: "px-4 py-4 text-right tabular-nums", render: (row) => Number(row.stock ?? 0).toLocaleString("id-ID") },
    { key: "status", header: "Status", render: (row) => <Badge variant={row.status === "active" ? "success" : row.status === "draft" ? "warning" : "secondary"} className="min-w-[66px] justify-center">{row.status === "active" ? "Normal" : row.status === "draft" ? "Draft" : "Archived"}</Badge> },
    { key: "created", header: "Added date", cellClassName: "whitespace-nowrap px-4 py-4 text-xs text-muted-foreground", render: (row) => date(row.createdAt) },
    { key: "updated", header: "Updated at", cellClassName: "whitespace-nowrap px-4 py-3.5 text-xs text-muted-foreground", render: (row) => date(row.updatedAt) },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">All Products</h1>
        <Link href="/admin/products/new" className={buttonVariants({ variant: "default", size: "default", className: "h-9 shrink-0" })}>
          <Plus size={15} /> Add product
        </Link>
      </div>
      {(params.created || params.updated) && <div className="rounded-lg border border-border bg-muted px-4 py-2.5 text-xs text-foreground">{params.created ? "Product created successfully." : "Product updated successfully."}</div>}
      <AdminDataTable
        rows={rows as ProductRow[]} columns={columns} page={currentPage} totalPages={totalPages} totalCount={totalCount}
        basePath="/admin/products" query={query} status={status} sort={sort} minWidth="1200px"
        emptyTitle={query || status ? "No matching products" : "No products yet"}
        emptyDescription="Products you add will appear in this table."
        emptyAction={!query && !status ? <Link href="/admin/products/new" className={buttonVariants({ size: "sm", className: "mt-5" })}><Plus size={14}/> Add first product</Link> : undefined}
        toolbar={<ProductFilters query={query} status={status} sort={sort} />}
      />
    </div>
  );
}
