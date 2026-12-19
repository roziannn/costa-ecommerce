import Image from "next/image";
import Link from "next/link";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { ArrowRight, ArrowUpRight, BadgeCheck, Box, ChevronRight, Clock3, Heart, Instagram, PackageCheck, ShieldCheck, Truck } from "lucide-react";

import { db } from "@/db/client";
import { categories, inventories, productCategories, productDiscounts, productImages, productVariants, products, stores, storeSettings } from "@/db/schema";
import StorefrontNavbar from "@/components/storefront/storefront-navbar";

type SearchParams = Promise<{ q?: string }>;
const money = (value: string | null) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(value ?? 0));
function CategoryIcon({ name }: { name: string }) {
  const key = name.toLowerCase();
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.45, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  let drawing;
  if (/accessor|bag|tas|wallet/.test(key)) {
    drawing = <><path d="M5.2 9.2h13.6l1.1 10.1a1.7 1.7 0 0 1-1.7 1.9H5.8a1.7 1.7 0 0 1-1.7-1.9L5.2 9.2Z"/><path d="M8.1 9.2V7a3.9 3.9 0 0 1 7.8 0v2.2"/></>;
  } else if (/daily|essential|care|personal/.test(key)) {
    drawing = <><path d="M6.2 8.1h5.2l.8 2v9.1a1.5 1.5 0 0 1-1.5 1.5H6.9a1.5 1.5 0 0 1-1.5-1.5v-9.1l.8-2Z"/><path d="M7.5 8.1V5.8h2.6v2.3M8.1 4.2h1.4M7.1 12.2h3.4"/><rect x="14.1" y="13.2" width="6.2" height="7.5" rx="1.1"/><path d="M14.1 15.6h6.2M15.9 13.2v-1.5h2.6v1.5"/></>;
  } else if (/decor|home|living/.test(key)) {
    drawing = <><path d="m7.2 4.8 9.6 0 2.2 7.5H5l2.2-7.5Z"/><path d="M12 12.3v7M8.5 20h7"/></>;
  } else if (/electronic|tech|gadget/.test(key)) {
    drawing = <><path d="M4.1 13v-1.1a7.9 7.9 0 0 1 15.8 0V13"/><path d="M4.1 12.2h2.1a1.8 1.8 0 0 1 1.8 1.8v4.1a1.8 1.8 0 0 1-1.8 1.8H5.9a1.8 1.8 0 0 1-1.8-1.8v-5.9ZM19.9 12.2h-2.1a1.8 1.8 0 0 0-1.8 1.8v4.1a1.8 1.8 0 0 0 1.8 1.8h.3a1.8 1.8 0 0 0 1.8-1.8v-5.9Z"/></>;
  } else if (/fashion|apparel|clothing/.test(key)) {
    drawing = <><path d="m8.1 4.3 3.9 1.9 3.9-1.9 5 4.1-3.1 3.7-2.1-1.3v9.1H8.3v-9.1l-2.1 1.3-3.1-3.7 5-4.1Z"/><path d="m8.1 4.3 1.5 3.1h4.8l1.5-3.1"/></>;
  } else {
    drawing = <><path d="M12 20.2v-8.4"/><path d="M12 14.2C6.8 14.2 4 11 4 6c5.2 0 8 3.2 8 8.2Z"/><path d="M12 11.3c0-5 2.8-8.2 8-8.2 0 5-2.8 8.2-8 8.2Z"/></>;
  }
  return <svg aria-hidden="true" viewBox="0 0 24 24" className="h-9 w-9 text-black" {...common}>{drawing}</svg>;
}

const fallbackImages = [
  "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=900&q=85",
];

export default async function HomePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const query = params.q?.trim() ?? "";
  const [store] = await db.select({ id: stores.id, name: stores.name }).from(stores).where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  const [brandRecord] = store ? await db.select({ settingValue: storeSettings.settingValue }).from(storeSettings)
    .where(and(eq(storeSettings.storeId, store.id), eq(storeSettings.settingKey, "admin_preferences"))).limit(1) : [];
  const brand = (brandRecord?.settingValue ?? {}) as { siteName?: string; logoUrl?: string };

  const productRows = store ? await db.select({
    id: products.id, name: products.name, slug: products.slug, description: products.description, isFeatured: products.isFeatured,
    price: sql<string>`CASE WHEN ${productDiscounts.isActive} = true THEN ROUND(${productVariants.price} * (1 - ${productDiscounts.discountPercent} / 100), 2)::text ELSE ${productVariants.price}::text END`, compareAtPrice: sql<string | null>`CASE WHEN ${productDiscounts.isActive} = true THEN ${productVariants.price}::text ELSE NULL END`, sku: productVariants.sku,
    stock: inventories.quantityOnHand, categoryName: categories.name, imageUrl: productImages.url,
  }).from(products)
    .innerJoin(productVariants, and(eq(productVariants.productId, products.id), eq(productVariants.storeId, store.id), eq(productVariants.isDefault, true), eq(productVariants.isActive, true)))
    .leftJoin(productDiscounts, and(eq(productDiscounts.productId, products.id), eq(productDiscounts.storeId, store.id), eq(productDiscounts.isActive, true)))
    .leftJoin(inventories, and(eq(inventories.variantId, productVariants.id), eq(inventories.storeId, store.id)))
    .leftJoin(productCategories, eq(productCategories.productId, products.id))
    .leftJoin(categories, and(eq(categories.id, productCategories.categoryId), eq(categories.storeId, store.id)))
    .leftJoin(productImages, and(eq(productImages.productId, products.id), eq(productImages.storeId, store.id)))
    .where(and(eq(products.storeId, store.id), eq(products.status, "active"), query ? or(ilike(products.name, `%${query}%`), ilike(products.description, `%${query}%`)) : undefined))
    .orderBy(desc(products.isFeatured), desc(products.createdAt)).limit(12) : [];

  const categoryRows = store ? await db.select({ id: categories.id, name: categories.name, slug: categories.slug })
    .from(categories).where(and(eq(categories.storeId, store.id), eq(categories.isActive, true))).orderBy(categories.sortOrder, categories.name).limit(6) : [];

  const uniqueProducts = productRows.filter((product, index, all) => all.findIndex((item) => item.id === product.id) === index);
  const featured = uniqueProducts.filter((product) => product.isFeatured).slice(0, 1)[0] ?? uniqueProducts[0];
  const otherProducts = uniqueProducts.filter((product) => product.id !== featured?.id);
  const flashSaleProducts = uniqueProducts.filter((product) => product.compareAtPrice && Number(product.compareAtPrice) > Number(product.price)).slice(0, 4);

  return (
    <main className="min-h-screen bg-white text-slate-900">
      <StorefrontNavbar siteName={brand.siteName || store?.name || "Costa Commerce"} logoUrl={brand.logoUrl || ""} />
      <section id="home" className="relative isolate overflow-hidden bg-white">
        <div className="relative z-10 mx-auto grid min-h-[590px] max-w-[1440px] items-center gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[0.92fr_1.08fr] lg:px-12 lg:py-20">
          <div className="relative z-10 max-w-xl py-5">
            <h1 className="max-w-lg text-5xl font-semibold leading-[1.06] tracking-[-0.055em] text-slate-950 sm:text-6xl lg:text-[68px]">Thoughtful finds for <span className="font-serif font-normal italic">everyday living.</span></h1>
            <p className="mt-7 max-w-md text-sm leading-7 text-slate-600">Temukan pilihan produk yang dikurasi dengan cermat. Desain yang timeless, fungsi yang terasa, dan detail yang membuat hari lebih baik.</p>
            <div className="mt-9 flex flex-wrap items-center gap-4"><Link href="#products" className="inline-flex h-12 items-center gap-3 rounded-full bg-slate-950 px-6 text-xs font-semibold text-white transition hover:bg-slate-700">Belanja sekarang <ArrowUpRight size={16}/></Link><Link href="#about" className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 hover:text-slate-950">Kenali Costa <ArrowRight size={15}/></Link></div>
            <div className="mt-14 grid grid-cols-2 gap-5 border-t border-slate-300/70 pt-6">
              <div className="flex items-start gap-3">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="mt-0.5 h-5 w-5 shrink-0 text-slate-950" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2.75 6.5h11.5v10.25H2.75z"/><path d="M14.25 10h4.1l3 3.45v3.3h-7.1z"/><circle cx="7" cy="18.25" r="1.8"/><circle cx="18.25" cy="18.25" r="1.8"/><path d="M14.25 13.45h7.1"/>
                </svg>
                <div><p className="text-sm font-semibold tracking-tight text-slate-900">Pengiriman praktis</p><p className="mt-1 text-xs leading-5 text-slate-500">Informasi pesanan yang jelas</p></div>
              </div>
              <div className="flex items-start gap-3">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="mt-0.5 h-5 w-5 shrink-0 text-slate-950" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5.25 8.25h13.5l1.1 12H4.15z"/><path d="M8.25 8.25V6.5a3.75 3.75 0 0 1 7.5 0v1.75"/><path d="m9.1 14 2 2 4-4"/>
                </svg>
                <div><p className="text-sm font-semibold tracking-tight text-slate-900">Belanja nyaman</p><p className="mt-1 text-xs leading-5 text-slate-500">Pengalaman belanja yang sederhana</p></div>
              </div>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-[680px]">
            <div className="hidden"/><div className="relative grid grid-cols-[1.08fr_0.82fr] items-center gap-3 sm:gap-5">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[5px] bg-[#e5e7e2]"><Image unoptimized src="https://images.unsplash.com/photo-1490312278390-ab64016e0aa9?auto=format&fit=crop&w=1000&q=90" alt="Interior minimalis bernuansa natural" fill priority sizes="(max-width: 1024px) 55vw, 40vw" className="object-cover"/><div className="absolute inset-0 bg-slate-900/5"/></div>
              <div className="relative mt-20 aspect-[3/4] overflow-hidden rounded-[5px] bg-[#e5e7e2]"><Image unoptimized src="https://images.unsplash.com/photo-1494438639946-1ebd1d20bf85?auto=format&fit=crop&w=900&q=90" alt="Objek lifestyle pilihan Costa" fill priority sizes="(max-width: 1024px) 40vw, 30vw" className="object-cover"/></div>
              <div className="absolute -bottom-5 left-4 rounded-sm bg-white px-5 py-4 shadow-sm sm:left-8"><p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-slate-400">The Costa edit</p><p className="mt-1 font-serif text-xl italic text-slate-900">Made to be lived in.</p></div>
            </div>
          </div>
        </div>
      </section>


      

      <section id="flash-sale" className="relative isolate overflow-hidden bg-[#f7f8f6] py-16 sm:py-20">
        <div className="relative z-10 mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="mb-9 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-400">Penawaran terbatas</p>
              <div className="mt-3 flex items-center gap-3">
                <h2 className="font-serif text-4xl italic tracking-tight text-slate-900">Flash Sale.</h2>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-950 px-3 py-1.5 text-[10px] font-semibold tabular-nums text-white"><Clock3 size={12} strokeWidth={2}/><span>00 : 00 : 00</span></span>
              </div>
              <p className="mt-2 text-xs text-slate-500">Nikmati harga spesial untuk produk pilihan Costa.</p>
            </div>
            <Link href="#products" className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 transition hover:text-slate-500">Lihat semua produk <ArrowRight size={14}/></Link>
          </div>
          {flashSaleProducts.length ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-2 sm:gap-x-6 lg:grid-cols-4">
              {flashSaleProducts.map((product, index) => {
                const discount = Math.round((1 - Number(product.price) / Number(product.compareAtPrice)) * 100);
                return (
                  <Link key={product.id} href={`/products/${product.id}`} className="group block">
                    <div className="relative aspect-[4/5] overflow-hidden bg-[#e5e7e2]">
                      <Image unoptimized src={product.imageUrl || fallbackImages[index % fallbackImages.length]} alt={product.name} fill sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw" className="object-cover transition duration-700 group-hover:scale-[1.04]"/>
                      <span className="absolute left-3 top-3 bg-slate-950 px-2.5 py-1.5 text-[10px] font-semibold text-white">-{discount}%</span>
                    </div>
                    <div className="pt-4">
                      <p className="text-[9px] font-semibold uppercase tracking-[0.17em] text-slate-400">{product.categoryName || "Costa collection"}</p>
                      <h3 className="mt-2 line-clamp-1 text-sm font-medium text-slate-900">{product.name}</h3>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900">{money(product.price)}</span>
                        <span className="text-[11px] text-slate-400 line-through">{money(product.compareAtPrice)}</span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="border border-dashed border-slate-300 bg-white/70 px-6 py-10 text-center">
              <p className="text-sm font-medium text-slate-800">Promo spesial segera hadir.</p>
              <p className="mt-2 text-xs text-slate-500">Produk dengan diskon aktif akan otomatis ditampilkan di sini.</p>
            </div>
          )}
        </div>
      </section>

      <section id="categories" className="mx-auto max-w-[1440px] px-5 py-20 sm:px-8 lg:px-12"><div className="mb-9 flex items-end justify-between"><div><p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-400">Explore the edit</p><h2 className="mt-3 font-serif text-3xl italic tracking-tight text-slate-900">Browse by category</h2></div><span className="hidden text-xs text-slate-400 sm:block">Discover something you’ll love</span></div>{categoryRows.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">{categoryRows.map((category, index) => <Link key={category.id} href={`/products?category=${encodeURIComponent(category.slug)}`} className="group flex min-h-44 flex-col justify-between border border-slate-200 bg-[#fafaf8] p-5 transition-colors duration-200 hover:border-slate-400 hover:bg-white"><span className="text-[10px] font-medium tabular-nums text-slate-400">0{index + 1}</span><div className="flex flex-1 items-center justify-center py-3 transition-transform group-hover:-translate-y-0.5"><CategoryIcon name={category.name}/></div><span className="flex items-center justify-between text-sm font-medium text-slate-800">{category.name}<ChevronRight size={15} className="text-slate-400 transition group-hover:translate-x-1"/></span></Link>)}</div> : <p className="text-sm text-slate-500">Kategori produk akan tampil di sini setelah ditambahkan dari dashboard admin.</p>}</section>

      <section id="products" className="bg-[#f7f8f6] py-20"><div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12"><div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-400">The collection</p><h2 className="mt-3 font-serif text-4xl italic tracking-tight text-slate-900">{query ? `Hasil untuk “${query}”` : "Selected for you."}</h2><p className="mt-2 text-xs text-slate-500">Temukan produk favoritmu dari koleksi Costa.</p></div><span className="text-xs text-slate-500">{uniqueProducts.length} produk tersedia</span></div>
        {uniqueProducts.length ? <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-2 sm:gap-x-6 lg:grid-cols-4">{uniqueProducts.map((product, index) => {const discounted = product.compareAtPrice && Number(product.compareAtPrice) > Number(product.price); const discount = discounted ? Math.round((1 - Number(product.price) / Number(product.compareAtPrice)) * 100) : 0; return <Link key={product.id} href={`/products/${product.id}`} className="group block"><div className="relative aspect-[4/5] overflow-hidden bg-[#e9ebe7]"><Image unoptimized src={product.imageUrl || fallbackImages[index % fallbackImages.length]} alt={product.name} fill sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw" className="object-cover transition duration-700 group-hover:scale-[1.04]"/>{discounted && <span className="absolute left-3 top-3 bg-white px-2.5 py-1.5 text-[9px] font-semibold tracking-wide text-slate-900">-{discount}%</span>}<span className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-slate-800 shadow-sm"><Heart size={15} strokeWidth={1.6}/></span></div><div className="pt-4"><p className="text-[9px] font-semibold uppercase tracking-[0.17em] text-slate-400">{product.categoryName || "Costa collection"}</p><h3 className="mt-2 line-clamp-1 text-sm font-medium text-slate-900">{product.name}</h3>{product.description && <p className="mt-1 line-clamp-1 text-[11px] text-slate-500">{product.description}</p>}<div className="mt-3 flex flex-wrap items-center gap-2"><span className="text-sm font-semibold text-slate-900">{money(product.price)}</span>{discounted && <span className="text-[11px] text-slate-400 line-through">{money(product.compareAtPrice)}</span>}</div><p className="mt-2 text-[10px] text-slate-400">{Number(product.stock ?? 0) > 0 ? "Ready to ship" : "Stok habis"}</p></div></Link>})}</div> : <div className="border border-dashed border-slate-300 bg-white px-6 py-16 text-center"><Box size={28} strokeWidth={1.3} className="mx-auto text-slate-400"/><h3 className="mt-4 text-base font-semibold text-slate-900">Belum ada produk untuk ditampilkan</h3><p className="mx-auto mt-2 max-w-md text-xs leading-6 text-slate-500">Tambahkan produk dan ubah statusnya menjadi Active dari dashboard admin. Produk aktif akan otomatis muncul di halaman ini.</p><Link href="/admin/products" className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-slate-900 underline underline-offset-4">Kelola produk <ArrowUpRight size={14}/></Link></div>}
        {uniqueProducts.length > 0 && <div className="mt-12 text-center"><span className="inline-flex items-center gap-2 border-b border-slate-400 pb-2 text-xs font-semibold text-slate-800">You’re viewing our latest edit <ArrowRight size={14}/></span></div>}
      </div></section>

      <section id="about" className="mx-auto grid max-w-[1440px] gap-8 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:items-center lg:px-12"><div className="overflow-hidden bg-[#e9ebe7]"><Image unoptimized src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=85" alt="Suasana toko dengan kurasi produk" width={1200} height={850} className="h-full min-h-[300px] w-full object-cover"/></div><div className="max-w-lg lg:pl-12"><p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-400">A note from Costa</p><h2 className="mt-4 font-serif text-4xl italic leading-tight tracking-tight text-slate-900">Less, but better. Always.</h2><p className="mt-5 text-sm leading-7 text-slate-600">Costa hadir untuk membantu menemukan barang-barang yang terasa tepat — sederhana, fungsional, dan menyenangkan untuk digunakan setiap hari. Kami percaya pilihan yang baik tidak harus berlebihan.</p><Link href="#products" className="mt-8 inline-flex items-center gap-3 text-xs font-semibold text-slate-900">Jelajahi koleksi <ArrowRight size={15}/></Link></div></section>

      <footer className="bg-[#111713] text-white"><div className="mx-auto flex max-w-[1440px] flex-col gap-8 px-5 py-12 sm:px-8 md:flex-row md:items-end md:justify-between lg:px-12"><div><p className="text-lg font-bold tracking-[0.2em]">COSTA</p><p className="mt-3 max-w-xs text-xs leading-6 text-slate-400">Thoughtful finds for everyday living. Made to be lived in.</p></div><div className="flex flex-wrap items-center gap-6 text-xs text-slate-300"><Link href="#home" className="hover:text-white">Beranda</Link><Link href="#products" className="hover:text-white">Produk</Link><Link href="#about" className="hover:text-white">Tentang kami</Link><Link href="/sign-in" className="hover:text-white">Akun</Link><span className="flex items-center gap-2"><Instagram size={14}/> @costa.store</span></div><p className="text-[10px] text-slate-500">© {new Date().getFullYear()} Costa. All rights reserved.</p></div></footer>
    </main>
  );
}
