import Image from "next/image";
import Link from "next/link";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { ArrowRight, BadgePercent, Sparkles } from "lucide-react";

import { db } from "@/db/client";
import { inventories, productDiscounts, productImages, productVariants, products, stores } from "@/db/schema";
import StorefrontNavbar from "@/components/storefront/storefront-navbar";
import StorefrontFooter from "@/components/storefront/storefront-footer";
import CustomerServiceFloat from "@/components/storefront/customer-service-float";

const money = (value: string | null) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(value ?? 0));

const fallbackImage = "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=85";

export default async function PromoPage() {
  const [store] = await db.select({ id: stores.id, name: stores.name })
    .from(stores)
    .where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active")))
    .limit(1);

  const promoProducts = store ? await db.select({
    id: products.id,
    name: products.name,
    description: products.description,
    price: sql<string>`ROUND(${productVariants.price} * (1 - ${productDiscounts.discountPercent} / 100), 2)::text`,
    originalPrice: productVariants.price,
    discountPercent: productDiscounts.discountPercent,
    stock: inventories.quantityOnHand,
    imageUrl: sql<string | null>`(
      select pi.url from "CORE_ProductImages" pi
      where pi.product_id = ${products.id} and pi.store_id = ${store.id}
      order by pi.sort_order asc, pi.created_at asc
      limit 1
    )`,
  })
    .from(products)
    .innerJoin(productVariants, and(
      eq(productVariants.productId, products.id),
      eq(productVariants.storeId, store.id),
      eq(productVariants.isDefault, true),
      eq(productVariants.isActive, true),
    ))
    .innerJoin(productDiscounts, and(
      eq(productDiscounts.productId, products.id),
      eq(productDiscounts.storeId, store.id),
      eq(productDiscounts.isActive, true),
    ))
    .leftJoin(inventories, and(
      eq(inventories.variantId, productVariants.id),
      eq(inventories.storeId, store.id),
    ))
    .where(and(eq(products.storeId, store.id), eq(products.status, "active")))
    .orderBy(desc(productDiscounts.discountPercent), asc(products.name)) : [];

  return (
    <main className="min-h-screen bg-white text-slate-900">
      <StorefrontNavbar siteName="Costa" logoUrl="" />
      <section className="bg-[#f5f5f2]">
        <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 sm:py-20 lg:px-12">
          <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-500">
            <Sparkles size={13} /> Special offers from Costa
          </p>
          <div className="mt-5 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <h1 className="font-serif text-5xl italic tracking-tight text-slate-950 sm:text-6xl">Promo & special offers.</h1>
              <p className="mt-5 max-w-xl text-sm leading-7 text-slate-600">
                Temukan produk pilihan dengan harga spesial. Semua produk dengan diskon aktif kami kumpulkan di satu tempat.
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-600">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white"><BadgePercent size={19}/></span>
              <span><strong className="block text-lg text-slate-950">{promoProducts.length}</strong>produk sedang promo</span>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-5 py-14 sm:px-8 sm:py-16 lg:px-12">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400">Worth a look</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">Produk dengan diskon</h2>
          </div>
          <Link href="/#products" className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 hover:text-black">
            Semua produk <ArrowRight size={14}/>
          </Link>
        </div>

        {promoProducts.length > 0 ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
            {promoProducts.map((product) => {
              const discount = Math.round(Number(product.discountPercent));
              const saved = Number(product.originalPrice) - Number(product.price);
              return (
                <Link key={product.id} href={`/products/${product.id}`} className="group block">
                  <div className="relative aspect-[4/5] overflow-hidden bg-[#f1f1ed]">
                    <Image unoptimized src={product.imageUrl || fallbackImage} alt={product.name} fill sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw" className="object-cover transition duration-700 group-hover:scale-[1.04]"/>
                    <span className="absolute left-3 top-3 inline-flex items-center gap-1 bg-slate-950 px-2.5 py-1.5 text-[10px] font-semibold text-white">
                      <BadgePercent size={12}/> -{discount}%
                    </span>
                    {Number(product.stock ?? 0) <= 0 && <span className="absolute bottom-3 left-3 bg-white/95 px-2.5 py-1.5 text-[10px] font-semibold text-slate-700">Stok habis</span>}
                  </div>
                  <div className="pt-4">
                    <h3 className="line-clamp-1 text-sm font-medium text-slate-900">{product.name}</h3>
                    {product.description && <p className="mt-1 line-clamp-1 text-[11px] text-slate-500">{product.description}</p>}
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-950">{money(product.price)}</span>
                      <span className="text-[11px] text-slate-400 line-through">{money(product.originalPrice)}</span>
                    </div>
                    <p className="mt-1 text-[10px] font-medium text-emerald-700">Hemat {money(String(saved))}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="border border-dashed border-slate-200 px-6 py-16 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#f7f8f6]"><BadgePercent size={22} className="text-slate-400"/></span>
            <h3 className="mt-4 text-base font-semibold text-slate-900">Belum ada produk promo</h3>
            <p className="mx-auto mt-2 max-w-md text-xs leading-6 text-slate-500">Produk akan otomatis muncul di halaman ini ketika diskonnya diaktifkan melalui dashboard admin.</p>
            <Link href="/#products" className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-slate-900 underline underline-offset-4">Jelajahi semua produk <ArrowRight size={14}/></Link>
          </div>
        )}
      </section>
      <StorefrontFooter siteName={store?.name || "Costa"}/>
      <CustomerServiceFloat />
    </main>
  );
}
