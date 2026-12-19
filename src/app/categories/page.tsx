import Link from "next/link";
import { and, asc, eq } from "drizzle-orm";
import { ArrowUpRight, BriefcaseBusiness, Gem, House, Package, Shirt, Sparkles, Tag } from "lucide-react";

import { db } from "@/db/client";
import { categories, stores, storeSettings } from "@/db/schema";
import StorefrontNavbar from "@/components/storefront/storefront-navbar";

function CategoryIcon({ name }: { name: string }) {
  const key = name.toLowerCase();
  const Icon = /fashion|apparel|clothing|pakaian/.test(key) ? Shirt
    : /home|living|decor|rumah/.test(key) ? House
    : /accessor|bag|tas|jewelry/.test(key) ? Gem
    : /office|work|stationery|kerja/.test(key) ? BriefcaseBusiness
    : /beauty|care|personal/.test(key) ? Sparkles
    : /sale|promo|special/.test(key) ? Tag
    : Package;
  return <Icon aria-hidden="true" size={30} strokeWidth={1.35} className="text-slate-800"/>;
}

export default async function CategoriesPage() {
  const [store] = await db.select({ id: stores.id, name: stores.name })
    .from(stores).where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  const [brandRecord] = store ? await db.select({ settingValue: storeSettings.settingValue })
    .from(storeSettings).where(and(eq(storeSettings.storeId, store.id), eq(storeSettings.settingKey, "admin_preferences"))).limit(1) : [];
  const brand = (brandRecord?.settingValue ?? {}) as { siteName?: string; logoUrl?: string };
  const categoryRows = store ? await db.select({ id: categories.id, name: categories.name, slug: categories.slug })
    .from(categories).where(and(eq(categories.storeId, store.id), eq(categories.isActive, true)))
    .orderBy(asc(categories.sortOrder), asc(categories.name)) : [];

  return (
    <main className="min-h-screen bg-white text-slate-900">
      <StorefrontNavbar siteName={brand.siteName || store?.name || "Costa"} logoUrl={brand.logoUrl || ""}/>
      <section className="bg-[#f7f8f6]">
        <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 sm:py-20 lg:px-12">
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-400">Explore the edit</p>
          <h1 className="mt-3 font-serif text-5xl italic tracking-tight text-slate-950 sm:text-6xl">Browse by category.</h1>
          <p className="mt-5 max-w-xl text-sm leading-7 text-slate-600">Temukan koleksi Costa berdasarkan kategori yang kamu cari. Pilih kategori untuk melihat semua produk di dalamnya.</p>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-5 py-14 sm:px-8 sm:py-20 lg:px-12">
        <div className="mb-9 flex items-end justify-between gap-4">
          <div><p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-400">The Costa collection</p><h2 className="mt-3 font-serif text-3xl italic tracking-tight text-slate-900">All categories</h2></div>
          <span className="text-xs text-slate-400">{categoryRows.length} kategori</span>
        </div>
        {categoryRows.length ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
            {categoryRows.map((category, index) => (
              <Link key={category.id} href={`/products?category=${encodeURIComponent(category.slug)}`} className="group flex min-h-48 flex-col justify-between border border-slate-200 bg-[#fafaf8] p-5 transition-colors duration-200 hover:border-slate-400 hover:bg-white">
                <span className="text-[10px] font-medium tabular-nums text-slate-400">{String(index + 1).padStart(2, "0")}</span>
                <div className="flex flex-1 items-center justify-center py-5 transition-transform duration-300 group-hover:-translate-y-1"><CategoryIcon name={category.name}/></div>
                <span className="flex items-center justify-between gap-2 text-sm font-medium text-slate-800"><span className="truncate">{category.name}</span><ArrowUpRight size={15} className="shrink-0 text-slate-400 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5"/></span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="border border-dashed border-slate-200 px-6 py-16 text-center"><Package size={28} strokeWidth={1.3} className="mx-auto text-slate-400"/><h3 className="mt-4 text-base font-semibold text-slate-900">Belum ada kategori</h3><p className="mt-2 text-xs text-slate-500">Kategori aktif akan muncul di halaman ini setelah ditambahkan melalui dashboard admin.</p></div>
        )}
        <div className="mt-12 border-t border-slate-200 pt-7"><Link href="/products" className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 transition hover:text-slate-500">Lihat semua produk <ArrowUpRight size={14}/></Link></div>
      </section>
      <footer className="bg-[#111713] text-white"><div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-5 py-10 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-12"><p className="text-lg font-bold tracking-[0.2em]">COSTA</p><p className="text-[10px] text-slate-500">© {new Date().getFullYear()} Costa. All rights reserved.</p></div></footer>
    </main>
  );
}
