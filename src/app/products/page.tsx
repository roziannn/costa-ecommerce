import Image from "next/image";
import Link from "next/link";
import { and, asc, desc, eq, ilike, or, sql } from "drizzle-orm";
import { ArrowRight, SlidersHorizontal } from "lucide-react";

import { db } from "@/db/client";
import { categories, inventories, productCategories, productDiscounts, productImages, productVariants, products, stores, storeSettings } from "@/db/schema";
import StorefrontNavbar from "@/components/storefront/storefront-navbar";

type SearchParams = Promise<{ q?: string; minPrice?: string; maxPrice?: string; sort?: string; category?: string }>;
const money = (value: string | null) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(value ?? 0));
const fallbackImages = [
  "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=900&q=85",
];

export default async function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const query = params.q?.trim() ?? "";
  const minPrice = params.minPrice?.trim() ?? "";
  const maxPrice = params.maxPrice?.trim() ?? "";
  const sort = params.sort || "newest";
  const categorySlug = params.category || "";
  const min = minPrice !== "" && Number.isFinite(Number(minPrice)) ? Math.max(0, Number(minPrice)) : null;
  const max = maxPrice !== "" && Number.isFinite(Number(maxPrice)) ? Math.max(0, Number(maxPrice)) : null;

  const [store] = await db.select({ id: stores.id, name: stores.name })
    .from(stores).where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  const [brandRecord] = store ? await db.select({ settingValue: storeSettings.settingValue })
    .from(storeSettings).where(and(eq(storeSettings.storeId, store.id), eq(storeSettings.settingKey, "admin_preferences"))).limit(1) : [];
  const brand = (brandRecord?.settingValue ?? {}) as { siteName?: string; logoUrl?: string };

  const categoryRows = store ? await db.select({ id: categories.id, name: categories.name, slug: categories.slug })
    .from(categories).where(and(eq(categories.storeId, store.id), eq(categories.isActive, true)))
    .orderBy(asc(categories.sortOrder), asc(categories.name)) : [];
  const selectedCategory = categoryRows.find((item) => item.slug === categorySlug);

  const effectivePrice = sql`CASE WHEN ${productDiscounts.isActive} = true THEN ${productVariants.price} * (1 - ${productDiscounts.discountPercent} / 100) ELSE ${productVariants.price} END`;
  const whereConditions = [
    eq(products.storeId, store?.id ?? "00000000-0000-0000-0000-000000000000"),
    eq(products.status, "active"),
    eq(productVariants.isActive, true),
    eq(productVariants.isDefault, true),
    query ? or(ilike(products.name, `%${query}%`), ilike(products.description, `%${query}%`)) : undefined,
    selectedCategory ? eq(productCategories.categoryId, selectedCategory.id) : undefined,
    min !== null ? sql`${effectivePrice} >= ${min}` : undefined,
    max !== null ? sql`${effectivePrice} <= ${max}` : undefined,
  ];

  const orderBy = sort === "price-low" ? [asc(effectivePrice), desc(products.createdAt)]
    : sort === "price-high" ? [desc(effectivePrice), desc(products.createdAt)]
    : sort === "oldest" ? [asc(products.createdAt)]
    : [desc(products.createdAt)];

  const rows = store ? await db.select({
    id: products.id,
    name: products.name,
    description: products.description,
    createdAt: products.createdAt,
    price: sql<string>`CASE WHEN ${productDiscounts.isActive} = true THEN ROUND(${productVariants.price} * (1 - ${productDiscounts.discountPercent} / 100), 2)::text ELSE ${productVariants.price}::text END`,
    compareAtPrice: sql<string | null>`CASE WHEN ${productDiscounts.isActive} = true THEN ${productVariants.price}::text ELSE NULL END`,
    stock: inventories.quantityOnHand,
    categoryName: categories.name,
    imageUrl: productImages.url,
  }).from(products)
    .innerJoin(productVariants, and(eq(productVariants.productId, products.id), eq(productVariants.storeId, store.id), eq(productVariants.isDefault, true), eq(productVariants.isActive, true)))
    .leftJoin(productDiscounts, and(eq(productDiscounts.productId, products.id), eq(productDiscounts.storeId, store.id), eq(productDiscounts.isActive, true)))
    .leftJoin(inventories, and(eq(inventories.variantId, productVariants.id), eq(inventories.storeId, store.id)))
    .leftJoin(productCategories, eq(productCategories.productId, products.id))
    .leftJoin(categories, and(eq(categories.id, productCategories.categoryId), eq(categories.storeId, store.id)))
    .leftJoin(productImages, and(eq(productImages.productId, products.id), eq(productImages.storeId, store.id)))
    .where(and(...whereConditions))
    .orderBy(...orderBy)
    .limit(100) : [];

  const uniqueProducts = rows.filter((product, index, all) => all.findIndex((item) => item.id === product.id) === index);
  const hasFilters = Boolean(query || minPrice || maxPrice || categorySlug || sort !== "newest");

  return (
    <main className="min-h-screen bg-white text-slate-900">
      <StorefrontNavbar siteName={brand.siteName || store?.name || "Costa"} logoUrl={brand.logoUrl || ""}/>
      <section className="bg-[#f7f8f6]">
        <div className="mx-auto max-w-[1440px] px-5 py-14 sm:px-8 sm:py-16 lg:px-12">
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-400">The Costa collection</p>
          <h1 className="mt-3 font-serif text-5xl italic tracking-tight text-slate-950 sm:text-6xl">Semua Produk.</h1>
          <p className="mt-4 max-w-xl text-sm leading-7 text-slate-600">Jelajahi koleksi pilihan Costa dan temukan produk yang sesuai dengan kebutuhanmu.</p>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-5 py-10 sm:px-8 lg:px-12">
        <div className="grid gap-10 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-12">
          <aside className="lg:sticky lg:top-28 lg:h-fit">
            <div className="mb-5 flex items-center gap-2">
              <SlidersHorizontal size={15} className="text-slate-500"/>
              <h2 className="text-sm font-semibold text-slate-950">Filter produk</h2>
            </div>
            <form action="/products" method="get" className="space-y-5 border-y border-slate-200 py-5">
              <div>
                <label htmlFor="q" className="mb-2 block text-[11px] font-semibold text-slate-600">Cari produk</label>
                <div className="relative">
                  <input id="q" name="q" type="search" defaultValue={query} placeholder="Nama produk..." autoComplete="off" className="h-11 w-full rounded-sm border border-slate-200 bg-white py-2 pl-3 pr-11 text-xs outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200"/>
                  <button type="submit" aria-label="Cari produk" className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-slate-500 transition hover:text-slate-950"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4"><circle cx="10.8" cy="10.8" r="6.3"/><path d="m15.5 15.5 4.2 4.2"/></svg></button>
                </div>
              </div>
              <div>
                <p className="mb-2 text-[11px] font-semibold text-slate-600">Rentang harga</p>
                <div className="grid grid-cols-2 gap-2">
                  <input aria-label="Harga minimum" name="minPrice" type="number" min="0" defaultValue={minPrice} placeholder="Min. Rp" className="h-10 min-w-0 w-full rounded-sm border border-slate-200 bg-white px-2 text-xs outline-none focus:border-slate-500"/>
                  <input aria-label="Harga maksimum" name="maxPrice" type="number" min="0" defaultValue={maxPrice} placeholder="Maks. Rp" className="h-10 min-w-0 w-full rounded-sm border border-slate-200 bg-white px-2 text-xs outline-none focus:border-slate-500"/>
                </div>
              </div>
              <div>
                <label htmlFor="category" className="mb-2 block text-[11px] font-semibold text-slate-600">Kategori</label>
                <select id="category" name="category" defaultValue={categorySlug} className="h-11 w-full rounded-sm border border-slate-200 bg-white px-3 text-xs outline-none focus:border-slate-500">
                  <option value="">Semua kategori</option>
                  {categoryRows.map((category) => <option key={category.id} value={category.slug}>{category.name}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="sort" className="mb-2 block text-[11px] font-semibold text-slate-600">Urutkan</label>
                <select id="sort" name="sort" defaultValue={sort} className="h-11 w-full rounded-sm border border-slate-200 bg-white px-3 text-xs outline-none focus:border-slate-500">
                  <option value="newest">Terbaru (Newest)</option>
                  <option value="oldest">Terlama</option>
                  <option value="price-low">Harga terendah</option>
                  <option value="price-high">Harga tertinggi</option>
                </select>
              </div>
              <div className="flex gap-2 pt-1">
                <button type="submit" className="inline-flex h-11 flex-1 items-center justify-center gap-2 bg-slate-950 px-4 text-xs font-semibold text-white transition hover:bg-slate-700">Cari & terapkan filter</button>
                {hasFilters && <Link href="/products" className="inline-flex h-11 items-center justify-center border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50">Reset</Link>}
              </div>
            </form>
          </aside>

          <div className="min-w-0">
            <div className="mb-7 flex items-end justify-between gap-4 border-b border-slate-200 pb-5">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">Product listing</p>
                <h2 className="mt-2 text-xl font-semibold tracking-tight text-slate-950">{selectedCategory?.name || (query ? `Hasil untuk “${query}”` : "Jelajahi semua produk")}</h2>
              </div>
              <span className="shrink-0 text-xs text-slate-500">{uniqueProducts.length} produk ditemukan</span>
            </div>

            {uniqueProducts.length ? (
              <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-2 sm:gap-x-6 xl:grid-cols-3">
                {uniqueProducts.map((product, index) => {
                  const discounted = product.compareAtPrice && Number(product.compareAtPrice) > Number(product.price);
                  const discount = discounted ? Math.round((1 - Number(product.price) / Number(product.compareAtPrice)) * 100) : 0;
                  return <Link key={product.id} href={`/products/${product.id}`} className="group block">
                    <div className="relative aspect-[4/5] overflow-hidden bg-[#e9ebe7]">
                      <Image unoptimized src={product.imageUrl || fallbackImages[index % fallbackImages.length]} alt={product.name} fill sizes="(max-width: 640px) 50vw, (max-width: 1280px) 33vw, 25vw" className="object-cover transition duration-700 group-hover:scale-[1.04]"/>
                      {discounted && <span className="absolute left-3 top-3 bg-slate-950 px-2.5 py-1.5 text-[10px] font-semibold text-white">-{discount}%</span>}
                    </div>
                    <div className="pt-4">
                      <p className="text-[9px] font-semibold uppercase tracking-[0.17em] text-slate-400">{product.categoryName || "Costa collection"}</p>
                      <h3 className="mt-2 line-clamp-1 text-sm font-medium text-slate-900">{product.name}</h3>
                      {product.description && <p className="mt-1 line-clamp-1 text-[11px] text-slate-500">{product.description}</p>}
                      <div className="mt-3 flex flex-wrap items-center gap-2"><span className="text-sm font-semibold text-slate-900">{money(product.price)}</span>{discounted && <span className="text-[11px] text-slate-400 line-through">{money(product.compareAtPrice)}</span>}</div>
                      <p className="mt-2 text-[10px] text-slate-400">{Number(product.stock ?? 0) > 0 ? "Ready to ship" : "Stok habis"}</p>
                    </div>
                  </Link>;
                })}
              </div>
            ) : (
              <div className="border border-dashed border-slate-200 px-6 py-16 text-center">
                <h3 className="text-base font-semibold text-slate-900">Produk tidak ditemukan</h3>
                <p className="mt-2 text-xs text-slate-500">Coba ubah rentang harga, kategori, atau kata pencarianmu.</p>
                <Link href="/products" className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-slate-900 underline underline-offset-4">Reset filter <ArrowRight size={14}/></Link>
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
