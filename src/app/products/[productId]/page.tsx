import Image from "next/image";
import Link from "next/link";
import { and, asc, desc, eq, notInArray, sql } from "drizzle-orm";
import { ArrowLeft, ArrowRight, Check, Star, UserRound } from "lucide-react";
import { notFound } from "next/navigation";
import { auth } from "@clerk/nextjs/server";

import { db } from "@/db/client";
import { categories, inventories, orderItems, orders, productCategories, productDiscounts, productImages, productVariants, products, orderRatings, stores } from "@/db/schema";
import StorefrontNavbar from "@/components/storefront/storefront-navbar";
import StorefrontFooter from "@/components/storefront/storefront-footer";
import ProductPurchaseOptions from "@/components/storefront/product-purchase-options";
import FavoriteToggle from "@/components/storefront/favorite-toggle";
import { isFavorite } from "@/app/account/favorites/actions";

const money = (value: string | null) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(value ?? 0));

const fallbackImage = "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1200&q=85";

export default async function ProductDetailPage({ params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params;
  const { userId } = await auth();
  const [store] = await db.select({ id: stores.id }).from(stores)
    .where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);

  if (!store) notFound();

  const [product] = await db.select({
    id: products.id,
    variantId: productVariants.id,
    name: products.name,
    slug: products.slug,
    description: products.description,
    price: sql<string>`CASE WHEN ${productDiscounts.isActive} = true THEN ROUND(${productVariants.price} * (1 - ${productDiscounts.discountPercent} / 100), 2)::text ELSE ${productVariants.price}::text END`,
    compareAtPrice: sql<string | null>`CASE WHEN ${productDiscounts.isActive} = true THEN ${productVariants.price}::text ELSE NULL END`,
    sku: productVariants.sku,
    stock: inventories.quantityOnHand,
    categoryName: categories.name,
  })
    .from(products)
    .innerJoin(productVariants, and(
      eq(productVariants.productId, products.id),
      eq(productVariants.storeId, store.id),
      eq(productVariants.isDefault, true),
      eq(productVariants.isActive, true),
    ))
    .leftJoin(productDiscounts, and(eq(productDiscounts.productId, products.id), eq(productDiscounts.storeId, store.id), eq(productDiscounts.isActive, true)))
    .leftJoin(inventories, and(eq(inventories.variantId, productVariants.id), eq(inventories.storeId, store.id)))
    .leftJoin(productCategories, eq(productCategories.productId, products.id))
    .leftJoin(categories, and(eq(categories.id, productCategories.categoryId), eq(categories.storeId, store.id)))
    .where(and(eq(products.id, productId), eq(products.storeId, store.id), eq(products.status, "active")))
    .limit(1);

  if (!product) notFound();

  const variantRows = await db.select({
    id: productVariants.id, name: productVariants.name, sku: productVariants.sku,
    price: sql<string>`CASE WHEN ${productDiscounts.isActive} = true THEN ROUND(${productVariants.price} * (1 - ${productDiscounts.discountPercent} / 100), 2)::text ELSE ${productVariants.price}::text END`,
    compareAtPrice: sql<string | null>`CASE WHEN ${productDiscounts.isActive} = true THEN ${productVariants.price}::text ELSE NULL END`,
    stock: inventories.quantityOnHand, isDefault: productVariants.isDefault,
  }).from(productVariants)
    .leftJoin(inventories, and(eq(inventories.variantId, productVariants.id), eq(inventories.storeId, store.id)))
    .leftJoin(productDiscounts, and(eq(productDiscounts.productId, product.id), eq(productDiscounts.storeId, store.id), eq(productDiscounts.isActive, true)))
    .where(and(eq(productVariants.productId, product.id), eq(productVariants.storeId, store.id), eq(productVariants.isActive, true)))
    .orderBy(desc(productVariants.isDefault), productVariants.createdAt);

  const initialSaved = userId ? await isFavorite(product.id) : false;

  const images = await db.select({ url: productImages.url, altText: productImages.altText })
    .from(productImages)
    .where(and(eq(productImages.productId, product.id), eq(productImages.storeId, store.id)))
    .orderBy(asc(productImages.sortOrder), asc(productImages.createdAt));

  const [sales] = await db.select({
    quantity: sql<string>`coalesce(sum(${orderItems.quantity}), 0)`,
  })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(and(
      eq(orderItems.productId, product.id),
      eq(orders.storeId, store.id),
      notInArray(orders.status, ["pending", "cancelled", "canceled", "failed", "refunded"]),
    ));

  const [ratingSummary] = await db.select({
    average: sql<string>`coalesce(avg(${orderRatings.rating}::numeric), 0)`,
    count: sql<string>`count(${orderRatings.id})`,
  })
    .from(orderRatings)
    .where(and(
      eq(orderRatings.storeId, store.id),
      sql`exists (
        select 1 from "CORE_OrderItems" oi
        where oi.order_id = ${orderRatings.orderId}
          and oi.product_id = ${product.id}
      )`,
    ));

  const reviewRows = await db.select({
    id: orderRatings.id,
    rating: orderRatings.rating,
    body: orderRatings.comment,
    createdAt: orderRatings.createdAt,
    customerEmail: orderRatings.customerEmail,
  })
    .from(orderRatings)
    .where(and(
      eq(orderRatings.storeId, store.id),
      sql`exists (
        select 1 from "CORE_OrderItems" oi
        where oi.order_id = ${orderRatings.orderId}
          and oi.product_id = ${product.id}
      )`,
    ))
    .orderBy(desc(orderRatings.createdAt))
    .limit(12);

  const imageUrl = images[0]?.url || fallbackImage;
  const discounted = product.compareAtPrice && Number(product.compareAtPrice) > Number(product.price);
  const discount = discounted ? Math.round((1 - Number(product.price) / Number(product.compareAtPrice)) * 100) : 0;

  return (
    <main className="min-h-screen bg-white text-slate-900">
      <StorefrontNavbar siteName="Costa" logoUrl="" />
      <div className="mx-auto max-w-[1280px] px-5 py-8 sm:px-8 lg:px-12">
        <Link href="/#products" className="inline-flex items-center gap-2 text-xs font-medium text-slate-500 transition hover:text-black">
          <ArrowLeft size={15} /> Kembali ke produk
        </Link>

        <div className="mt-8 grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_104px]">
            <div className="relative aspect-[4/5] overflow-hidden bg-[#f5f5f2]">
              <Image unoptimized src={imageUrl} alt={images[0]?.altText || product.name} fill priority sizes="(max-width: 640px) 100vw, (max-width: 1024px) 65vw, 55vw" className="object-cover" />
              {discounted && <span className="absolute left-4 top-4 bg-black px-3 py-1.5 text-[10px] font-semibold text-white">-{discount}%</span>}
            </div>
            {images.length > 1 && (
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-1">
                {images.slice(1, 5).map((image, index) => (
                  <div key={image.url + index} className="relative aspect-square overflow-hidden bg-[#f5f5f2]">
                    <Image unoptimized src={image.url} alt={image.altText || product.name} fill sizes="104px" className="object-cover" />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col pt-1 lg:py-8">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">{product.categoryName || "Costa collection"}</p>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">{product.name}</h1>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <span className="text-xl font-semibold text-slate-950">{money(product.price)}</span>
              {discounted && <><span className="text-sm text-slate-400 line-through">{money(product.compareAtPrice)}</span><span className="bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-700">Hemat {discount}%</span></>}
            </div>
            <div className="mt-7 h-px bg-slate-200" />
            <div className="mt-7">
              <h2 className="text-xs font-semibold text-slate-900">Deskripsi produk</h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-600">{product.description || "Produk pilihan Costa untuk menemani keseharianmu."}</p>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs">
              <span className="inline-flex items-center gap-1.5 text-slate-700">
                <Star size={14} fill={Number(ratingSummary?.count ?? 0) > 0 ? "currentColor" : "none"} strokeWidth={1.7} className="text-amber-500"/>
                <span className="font-semibold">{Number(ratingSummary?.count ?? 0) > 0 ? Number(ratingSummary.average).toFixed(1) : "—"}</span>
                <span className="text-slate-500">({Number(ratingSummary?.count ?? 0).toLocaleString("id-ID")} penilaian)</span>
              </span>
              <span className="h-3 w-px bg-slate-200" />
              <span className="font-medium text-slate-600">{Number(sales?.quantity ?? 0).toLocaleString("id-ID")} terjual</span>
              <span className="h-3 w-px bg-slate-200" />
            </div>
            <ProductPurchaseOptions variants={variantRows.map((variant) => ({ id: variant.id, name: variant.name, sku: variant.sku, price: variant.price, compareAtPrice: variant.compareAtPrice, stock: String(Number(variant.stock ?? 0)) }))}/>
            <div className="mt-3"><FavoriteToggle productId={product.id} initialSaved={initialSaved} signedIn={Boolean(userId)}/></div>
            <Link href="/#products" className="mt-10 inline-flex items-center gap-2 text-xs font-semibold text-slate-700 hover:text-black">Lanjut jelajahi produk <ArrowRight size={14}/></Link>
          </div>
        </div>

        <section id="reviews" className="mt-20 border-t border-slate-200 pt-12">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">Customer feedback</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">Ulasan pelanggan</h2>
              <p className="mt-2 text-sm text-slate-500">Cerita dan pengalaman pelanggan setelah menggunakan produk ini.</p>
            </div>
            <div className="flex items-center gap-3">
              <Star size={22} className="text-amber-500" fill="currentColor" strokeWidth={1.5}/>
              <div>
                <p className="text-xl font-semibold leading-none text-slate-950">{Number(ratingSummary?.count ?? 0) > 0 ? Number(ratingSummary.average).toFixed(1) : "—"}<span className="ml-1 text-xs font-normal text-slate-500">/ 5</span></p>
                <p className="mt-1 text-[11px] text-slate-500">{Number(ratingSummary?.count ?? 0).toLocaleString("id-ID")} penilaian</p>
              </div>
            </div>
          </div>

          {reviewRows.length > 0 ? (
            <div className="mt-8 divide-y divide-slate-200 border-y border-slate-200">
              {reviewRows.map((review) => (
                <article key={review.id} className="grid gap-3 py-6 sm:grid-cols-[190px_1fr] sm:gap-8">
                  <div>
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                        <UserRound size={18} strokeWidth={1.7} />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-slate-700">{review.customerEmail}</p>
                        <p className="mt-1 text-[11px] text-slate-400">{new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric" }).format(review.createdAt)}</p>
                      </div>
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center gap-1" aria-label={`Rating ${review.rating} dari 5`}>
                      {Array.from({ length: 5 }, (_, index) => <Star key={index} size={13} strokeWidth={1.5} className={index < Number(review.rating) ? "fill-amber-400 text-amber-400" : "text-slate-300"}/>)}
                    </div>
                    {review.body && <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-600">{review.body}</p>}
                    {!review.body && <p className="mt-2 text-xs text-slate-400">Pelanggan memberikan penilaian tanpa komentar.</p>}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="mt-8 border border-dashed border-slate-200 px-6 py-12 text-center">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-slate-100"><UserRound size={17} className="text-slate-400"/></div>
              <h3 className="mt-4 text-sm font-semibold text-slate-800">Belum ada ulasan</h3>
              <p className="mt-1 text-xs text-slate-500">Jadilah pelanggan pertama yang membagikan pengalamanmu.</p>
            </div>
          )}
        </section>
      </div>
      <StorefrontFooter siteName="Costa"/>
    </main>
  );
}
