import Image from "next/image";
import Link from "next/link";
import { and, desc, eq, ilike, or } from "drizzle-orm";
import { ArrowRight, ArrowUpRight, BadgeCheck, Box, ChevronRight, Clock3, Heart, Instagram, PackageCheck, ShieldCheck, Truck } from "lucide-react";

import { db } from "@/db/client";
import { categories, inventories, productCategories, productImages, productVariants, products, stores } from "@/db/schema";
import StorefrontNavbar from "@/components/storefront/storefront-navbar";

type SearchParams = Promise<{ q?: string }>;
const money = (value: string | null) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(value ?? 0));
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

  const productRows = store ? await db.select({
    id: products.id, name: products.name, slug: products.slug, description: products.description, isFeatured: products.isFeatured,
    price: productVariants.price, compareAtPrice: productVariants.compareAtPrice, sku: productVariants.sku,
    stock: inventories.quantityOnHand, categoryName: categories.name, imageUrl: productImages.url,
  }).from(products)
    .innerJoin(productVariants, and(eq(productVariants.productId, products.id), eq(productVariants.storeId, store.id), eq(productVariants.isDefault, true), eq(productVariants.isActive, true)))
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
      <StorefrontNavbar />
      <section id="home" className="relative isolate overflow-hidden bg-[#f4f1eb]">
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 -z-0 h-full w-full opacity-[0.19]" viewBox="0 0 1440 700" preserveAspectRatio="xMidYMid slice" fill="none">
          <g stroke="#c5a77f" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
            <path d="M-34 690 C45 570 62 452 84 332 C105 215 112 105 72 -24" />
            <path d="M18 555 C-2 514 -4 474 10 435 C48 448 65 488 58 526 C43 521 29 506 18 485" />
            <path d="M29 493 C58 469 93 463 124 477 C104 510 69 523 38 510" />
            <path d="M48 409 C21 369 18 331 35 294 C72 316 89 352 79 390 C61 379 48 359 40 338" />
            <path d="M65 344 C94 310 132 296 171 305 C151 347 113 368 76 359" />
            <path d="M78 260 C57 221 59 182 81 148 C114 176 124 215 107 250 C91 234 82 213 80 191" />
            <path d="M91 197 C119 158 158 139 198 143 C183 187 148 214 108 211" />
            <path d="M88 118 C72 78 80 39 106 8 C135 41 140 81 119 113 C105 96 99 74 101 52" />
            <path d="M99 61 C127 24 164 3 204 4 C190 47 156 74 116 76" />
            <path d="M84 332 C133 292 183 265 235 246 C292 225 341 202 385 160" />
            <path d="M184 271 C165 234 172 197 198 169 C228 202 233 240 211 272 C197 256 190 236 190 215" />
            <path d="M240 246 C238 207 258 174 294 157 C309 197 296 234 264 257 C257 237 259 216 270 196" />
            <path d="M302 207 C304 170 329 139 366 128 C375 169 357 205 323 222 C319 202 324 181 338 164" />
            <path d="M365 166 C377 130 408 105 447 102 C446 144 422 177 384 188 C385 167 394 147 411 133" />
            <path d="M-20 686 C43 633 94 604 147 583 C201 562 250 530 286 483" />
            <path d="M103 604 C85 568 91 531 117 504 C148 536 153 574 131 606 C116 589 109 570 110 549" />
            <path d="M167 568 C168 531 190 500 226 487 C237 527 222 563 190 580 C184 560 188 539 201 522" />
          </g>
          <g stroke="#c5a77f" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round" opacity="0.75">
            <path d="M1460 700 C1380 588 1360 473 1345 355 C1330 240 1337 126 1394 16" />
            <path d="M1405 565 C1430 525 1437 486 1424 447 C1387 462 1372 500 1382 537 C1397 529 1408 513 1416 491" />
            <path d="M1374 489 C1345 465 1310 459 1278 473 C1297 505 1332 518 1364 505" />
            <path d="M1362 374 C1389 335 1390 296 1372 260 C1336 284 1321 320 1332 357 C1350 345 1362 325 1369 303" />
            <path d="M1343 310 C1314 276 1276 263 1237 273 C1258 314 1296 334 1333 324" />
            <path d="M1340 210 C1362 170 1359 131 1336 97 C1303 126 1295 165 1313 199 C1329 182 1338 161 1337 140" />
            <path d="M1326 148 C1297 110 1260 91 1220 96 C1235 138 1270 164 1310 160" />
          </g>
        </svg>
        <div className="relative z-10 mx-auto grid min-h-[590px] max-w-[1440px] items-center gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[0.92fr_1.08fr] lg:px-12 lg:py-20">
          <div className="relative z-10 max-w-xl py-5">
            <h1 className="max-w-lg text-5xl font-semibold leading-[1.06] tracking-[-0.055em] text-slate-950 sm:text-6xl lg:text-[68px]">Thoughtful finds for <span className="font-serif font-normal italic">everyday living.</span></h1>
            <p className="mt-7 max-w-md text-sm leading-7 text-slate-600">Temukan pilihan produk yang dikurasi dengan cermat. Desain yang timeless, fungsi yang terasa, dan detail yang membuat hari lebih baik.</p>
            <div className="mt-9 flex flex-wrap items-center gap-4"><Link href="#products" className="inline-flex h-12 items-center gap-3 rounded-full bg-slate-950 px-6 text-xs font-semibold text-white transition hover:bg-slate-700">Belanja sekarang <ArrowUpRight size={16}/></Link><Link href="#about" className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 hover:text-slate-950">Kenali Costa <ArrowRight size={15}/></Link></div>
            <div className="mt-14 flex items-center gap-7 border-t border-slate-300/70 pt-6"><div><p className="text-xl font-semibold tracking-tight">Curated</p><p className="mt-1 text-[10px] uppercase tracking-widest text-slate-500">with intention</p></div><div className="h-9 w-px bg-slate-300"/><div><p className="text-xl font-semibold tracking-tight">Everyday</p><p className="mt-1 text-[10px] uppercase tracking-widest text-slate-500">made better</p></div></div>
          </div>
          <div className="relative mx-auto w-full max-w-[680px]">
            <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full bg-[#dce4dc] blur-3xl"/><div className="relative grid grid-cols-[1.08fr_0.82fr] items-center gap-3 sm:gap-5">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[5px] bg-[#e5e7e2]"><Image unoptimized src="https://images.unsplash.com/photo-1490312278390-ab64016e0aa9?auto=format&fit=crop&w=1000&q=90" alt="Interior minimalis bernuansa natural" fill priority sizes="(max-width: 1024px) 55vw, 40vw" className="object-cover"/><div className="absolute inset-0 bg-slate-900/5"/></div>
              <div className="relative mt-20 aspect-[3/4] overflow-hidden rounded-[5px] bg-[#e5e7e2]"><Image unoptimized src="https://images.unsplash.com/photo-1494438639946-1ebd1d20bf85?auto=format&fit=crop&w=900&q=90" alt="Objek lifestyle pilihan Costa" fill priority sizes="(max-width: 1024px) 40vw, 30vw" className="object-cover"/></div>
              <div className="absolute -bottom-5 left-4 rounded-sm bg-white px-5 py-4 shadow-sm sm:left-8"><p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-slate-400">The Costa edit</p><p className="mt-1 font-serif text-xl italic text-slate-900">Made to be lived in.</p></div>
            </div>
          </div>
        </div>
      </section>


      <section className="border-b border-slate-100 bg-white"><div className="mx-auto grid max-w-[1440px] gap-6 px-5 py-7 sm:grid-cols-3 sm:px-8 lg:px-12"><div className="flex items-center gap-3"><PackageCheck size={19} strokeWidth={1.5}/><div><p className="text-xs font-semibold">Pilihan terkurasi</p><p className="mt-1 text-[10px] text-slate-500">Produk pilihan untuk keseharian</p></div></div><div className="flex items-center gap-3"><Truck size={19} strokeWidth={1.5}/><div><p className="text-xs font-semibold">Pengiriman praktis</p><p className="mt-1 text-[10px] text-slate-500">Informasi pesanan yang jelas</p></div></div><div className="flex items-center gap-3"><ShieldCheck size={19} strokeWidth={1.5}/><div><p className="text-xs font-semibold">Belanja nyaman</p><p className="mt-1 text-[10px] text-slate-500">Pengalaman belanja yang sederhana</p></div></div></div></section>

      <section id="flash-sale" className="relative isolate overflow-hidden bg-[#f1f2ef] py-16 sm:py-20">
        <svg aria-hidden="true" viewBox="0 0 1440 620" preserveAspectRatio="xMidYMid slice" className="pointer-events-none absolute inset-0 -z-0 h-full w-full opacity-[0.22]" fill="none">
          <g stroke="#87958a" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round">
            <path d="M-35 250 C55 170 88 90 82 -25 M18 180 C-4 145 2 110 28 82 C58 112 60 148 37 178 C25 162 20 143 23 124 M40 130 C69 98 108 88 145 101 C124 139 88 155 51 146 M68 79 C95 48 133 34 171 43 C153 81 119 101 81 94 M-25 340 C65 300 130 260 190 198 M91 279 C77 244 88 210 117 187 C144 220 143 257 116 286 C104 267 100 247 105 227 M143 238 C174 210 212 202 249 216 C224 250 187 262 151 250" />
            <path d="M1475 370 C1370 300 1330 210 1345 105 M1400 300 C1428 267 1432 229 1412 195 C1378 222 1369 259 1386 292 C1400 276 1407 257 1404 237 M1370 225 C1338 196 1299 187 1262 202 C1285 237 1322 248 1358 235 M1360 143 C1334 110 1297 94 1258 101 C1275 140 1310 159 1348 151 M1460 510 C1382 475 1320 430 1270 370 M1365 455 C1381 419 1371 383 1340 360 C1316 394 1320 432 1348 459 C1358 440 1360 420 1353 401 M1310 402 C1274 380 1235 380 1201 401 C1232 430 1270 436 1304 416" />
          </g>
        </svg>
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
                  <article key={product.id} className="group">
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
                  </article>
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

      <section id="categories" className="mx-auto max-w-[1440px] px-5 py-20 sm:px-8 lg:px-12"><div className="mb-9 flex items-end justify-between"><div><p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-400">Explore the edit</p><h2 className="mt-3 font-serif text-3xl italic tracking-tight text-slate-900">Browse by category</h2></div><span className="hidden text-xs text-slate-400 sm:block">Discover something you’ll love</span></div>{categoryRows.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">{categoryRows.map((category, index) => <Link key={category.id} href="#products" className="group flex min-h-28 flex-col justify-between border border-slate-200 bg-[#fafaf8] p-4 transition hover:border-slate-400 hover:bg-white"><span className="text-[10px] text-slate-400">0{index + 1}</span><span className="flex items-center justify-between text-sm font-medium text-slate-800">{category.name}<ChevronRight size={15} className="text-slate-400 transition group-hover:translate-x-1"/></span></Link>)}</div> : <p className="text-sm text-slate-500">Kategori produk akan tampil di sini setelah ditambahkan dari dashboard admin.</p>}</section>

      <section id="products" className="bg-[#f7f8f6] py-20"><div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12"><div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-400">The collection</p><h2 className="mt-3 font-serif text-4xl italic tracking-tight text-slate-900">{query ? `Hasil untuk “${query}”` : "Selected for you."}</h2><p className="mt-2 text-xs text-slate-500">Temukan produk favoritmu dari koleksi Costa.</p></div><span className="text-xs text-slate-500">{uniqueProducts.length} produk tersedia</span></div>
        {uniqueProducts.length ? <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-2 sm:gap-x-6 lg:grid-cols-4">{uniqueProducts.map((product, index) => {const discounted = product.compareAtPrice && Number(product.compareAtPrice) > Number(product.price); const discount = discounted ? Math.round((1 - Number(product.price) / Number(product.compareAtPrice)) * 100) : 0; return <article key={product.id} className="group"><div className="relative aspect-[4/5] overflow-hidden bg-[#e9ebe7]"><Image unoptimized src={product.imageUrl || fallbackImages[index % fallbackImages.length]} alt={product.name} fill sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw" className="object-cover transition duration-700 group-hover:scale-[1.04]"/>{discounted && <span className="absolute left-3 top-3 bg-white px-2.5 py-1.5 text-[9px] font-semibold tracking-wide text-slate-900">-{discount}%</span>}<span className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-slate-800 shadow-sm"><Heart size={15} strokeWidth={1.6}/></span></div><div className="pt-4"><p className="text-[9px] font-semibold uppercase tracking-[0.17em] text-slate-400">{product.categoryName || "Costa collection"}</p><h3 className="mt-2 line-clamp-1 text-sm font-medium text-slate-900">{product.name}</h3>{product.description && <p className="mt-1 line-clamp-1 text-[11px] text-slate-500">{product.description}</p>}<div className="mt-3 flex flex-wrap items-center gap-2"><span className="text-sm font-semibold text-slate-900">{money(product.price)}</span>{discounted && <span className="text-[11px] text-slate-400 line-through">{money(product.compareAtPrice)}</span>}</div><p className="mt-2 text-[10px] text-slate-400">{Number(product.stock ?? 0) > 0 ? "Ready to ship" : "Stok habis"}</p></div></article>})}</div> : <div className="border border-dashed border-slate-300 bg-white px-6 py-16 text-center"><Box size={28} strokeWidth={1.3} className="mx-auto text-slate-400"/><h3 className="mt-4 text-base font-semibold text-slate-900">Belum ada produk untuk ditampilkan</h3><p className="mx-auto mt-2 max-w-md text-xs leading-6 text-slate-500">Tambahkan produk dan ubah statusnya menjadi Active dari dashboard admin. Produk aktif akan otomatis muncul di halaman ini.</p><Link href="/admin/products" className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-slate-900 underline underline-offset-4">Kelola produk <ArrowUpRight size={14}/></Link></div>}
        {uniqueProducts.length > 0 && <div className="mt-12 text-center"><span className="inline-flex items-center gap-2 border-b border-slate-400 pb-2 text-xs font-semibold text-slate-800">You’re viewing our latest edit <ArrowRight size={14}/></span></div>}
      </div></section>

      <section id="about" className="mx-auto grid max-w-[1440px] gap-8 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:items-center lg:px-12"><div className="overflow-hidden bg-[#e9ebe7]"><Image unoptimized src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=85" alt="Suasana toko dengan kurasi produk" width={1200} height={850} className="h-full min-h-[300px] w-full object-cover"/></div><div className="max-w-lg lg:pl-12"><p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-400">A note from Costa</p><h2 className="mt-4 font-serif text-4xl italic leading-tight tracking-tight text-slate-900">Less, but better. Always.</h2><p className="mt-5 text-sm leading-7 text-slate-600">Costa hadir untuk membantu menemukan barang-barang yang terasa tepat — sederhana, fungsional, dan menyenangkan untuk digunakan setiap hari. Kami percaya pilihan yang baik tidak harus berlebihan.</p><Link href="#products" className="mt-8 inline-flex items-center gap-3 text-xs font-semibold text-slate-900">Jelajahi koleksi <ArrowRight size={15}/></Link></div></section>

      <footer className="bg-[#111713] text-white"><div className="mx-auto flex max-w-[1440px] flex-col gap-8 px-5 py-12 sm:px-8 md:flex-row md:items-end md:justify-between lg:px-12"><div><p className="text-lg font-bold tracking-[0.2em]">COSTA</p><p className="mt-3 max-w-xs text-xs leading-6 text-slate-400">Thoughtful finds for everyday living. Made to be lived in.</p></div><div className="flex flex-wrap items-center gap-6 text-xs text-slate-300"><Link href="#home" className="hover:text-white">Beranda</Link><Link href="#products" className="hover:text-white">Produk</Link><Link href="#about" className="hover:text-white">Tentang kami</Link><Link href="/sign-in" className="hover:text-white">Akun</Link><span className="flex items-center gap-2"><Instagram size={14}/> @costa.store</span></div><p className="text-[10px] text-slate-500">© {new Date().getFullYear()} Costa. All rights reserved.</p></div></footer>
    </main>
  );
}
