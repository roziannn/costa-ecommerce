import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Heart, Leaf, Sparkles } from "lucide-react";
import { and, eq } from "drizzle-orm";

import { db } from "@/db/client";
import { stores, storeSettings } from "@/db/schema";
import StorefrontNavbar from "@/components/storefront/storefront-navbar";

export default async function AboutPage() {
  const [store] = await db.select({ id: stores.id, name: stores.name })
    .from(stores).where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  const [brandRecord] = store ? await db.select({ settingValue: storeSettings.settingValue })
    .from(storeSettings).where(and(eq(storeSettings.storeId, store.id), eq(storeSettings.settingKey, "admin_preferences"))).limit(1) : [];
  const brand = (brandRecord?.settingValue ?? {}) as { siteName?: string; logoUrl?: string };
  const name = brand.siteName || store?.name || "Costa";

  return (
    <main className="min-h-screen bg-white text-slate-900">
      <StorefrontNavbar siteName={name} logoUrl={brand.logoUrl || ""}/>
      <section className="bg-[#f7f8f6]">
        <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-400">A note from {name}</p>
          <h1 className="mt-4 max-w-3xl font-serif text-5xl italic leading-[1.08] tracking-tight text-slate-950 sm:text-7xl">Less, but better. Always.</h1>
          <p className="mt-7 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base sm:leading-8">Kami percaya hal-hal sederhana dapat membuat keseharian terasa lebih baik. Karena itu, setiap pilihan sebaiknya punya alasan, fungsi, dan cerita.</p>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1440px] gap-10 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-2 lg:items-center lg:gap-16 lg:px-12">
        <div className="relative aspect-[5/4] overflow-hidden bg-[#e9ebe7]">
          <Image unoptimized src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1400&q=90" alt="Suasana ruang retail dengan kurasi produk" fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover"/>
        </div>
        <div className="max-w-xl">
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-400">Our point of view</p>
          <h2 className="mt-4 font-serif text-4xl italic leading-tight tracking-tight text-slate-900 sm:text-5xl">Thoughtful finds for everyday living.</h2>
          <p className="mt-6 text-sm leading-7 text-slate-600"> {name} hadir untuk membantu menemukan barang-barang yang terasa tepat — sederhana, fungsional, dan menyenangkan untuk digunakan setiap hari. Kami ingin pengalaman memilih produk terasa lebih tenang, jelas, dan menyenangkan.</p>
          <p className="mt-4 text-sm leading-7 text-slate-600">Bukan tentang memiliki lebih banyak, tetapi menemukan pilihan yang benar-benar berarti dan bisa menjadi bagian dari keseharian.</p>
          <Link href="/products" className="mt-8 inline-flex items-center gap-3 text-xs font-semibold text-slate-900 transition hover:text-slate-500">Jelajahi koleksi <ArrowRight size={15}/></Link>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div><p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-400">A little inspiration</p><h2 className="mt-3 font-serif text-4xl italic tracking-tight text-slate-900 sm:text-5xl">Scenes from the Costa edit.</h2></div>
          <p className="max-w-xs text-xs leading-6 text-slate-500">A collection of textures, spaces, and little details that inspire the way we live.</p>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          <figure className="group col-span-2 row-span-2">
            <div className="relative aspect-[4/5] overflow-hidden bg-[#e9ebe7] sm:aspect-[4/5]">
              <Image unoptimized src="https://images.unsplash.com/photo-1490312278390-ab64016e0aa9?auto=format&fit=crop&w=1200&q=90" alt="Ruang dengan cahaya alami dan furnitur minimalis" fill sizes="(max-width: 640px) 100vw, 50vw" className="object-cover transition duration-700 group-hover:scale-[1.03]"/>
              <span className="absolute bottom-4 left-4 bg-white/90 px-3 py-2 text-[10px] font-medium tracking-wide text-slate-800 backdrop-blur-sm">01 — The art of slow living</span>
            </div>
          </figure>
          <figure className="group">
            <div className="relative aspect-[4/5] overflow-hidden bg-[#e9ebe7]">
              <Image unoptimized src="https://images.unsplash.com/photo-1494438639946-1ebd1d20bf85?auto=format&fit=crop&w=800&q=85" alt="Detail dekorasi rumah bernuansa natural" fill sizes="(max-width: 640px) 50vw, 25vw" className="object-cover transition duration-700 group-hover:scale-[1.04]"/>
            </div>
            <figcaption className="pt-3"><p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-400">02 / Details</p><p className="mt-1 text-xs text-slate-700">Little things, thoughtfully chosen.</p></figcaption>
          </figure>
          <figure className="group">
            <div className="relative aspect-[4/5] overflow-hidden bg-[#e9ebe7]">
              <Image unoptimized src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=800&q=85" alt="Interior toko dengan display pilihan" fill sizes="(max-width: 640px) 50vw, 25vw" className="object-cover transition duration-700 group-hover:scale-[1.04]"/>
            </div>
            <figcaption className="pt-3"><p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-400">03 / Spaces</p><p className="mt-1 text-xs text-slate-700">Room to feel at home.</p></figcaption>
          </figure>
          <figure className="group col-span-2">
            <div className="relative aspect-[16/7] overflow-hidden bg-[#e9ebe7]">
              <Image unoptimized src="https://images.unsplash.com/photo-1449247709967-d4461a6a6103?auto=format&fit=crop&w=1200&q=85" alt="Komposisi ruang dan material dengan tekstur alami" fill sizes="(max-width: 640px) 100vw, 50vw" className="object-cover transition duration-700 group-hover:scale-[1.03]"/>
              <span className="absolute bottom-4 left-4 bg-white/90 px-3 py-2 text-[10px] font-medium tracking-wide text-slate-800 backdrop-blur-sm">04 — Everyday, elevated</span>
            </div>
          </figure>
        </div>
      </section>

      <section className="bg-[#f7f8f6]">
        <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 sm:py-20 lg:px-12">
          <div className="mb-10 max-w-xl"><p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-400">What matters to us</p><h2 className="mt-3 font-serif text-4xl italic tracking-tight text-slate-900">A considered way of living.</h2></div>
          <div className="grid gap-8 sm:grid-cols-3">
            <div className="border-t border-slate-300 pt-5"><Sparkles size={21} strokeWidth={1.4}/><h3 className="mt-5 text-sm font-semibold">Curated with care</h3><p className="mt-2 text-xs leading-6 text-slate-500">Pilihan yang dikurasi dengan perhatian pada detail, fungsi, dan kualitas pengalaman.</p></div>
            <div className="border-t border-slate-300 pt-5"><Heart size={21} strokeWidth={1.4}/><h3 className="mt-5 text-sm font-semibold">Made for everyday</h3><p className="mt-2 text-xs leading-6 text-slate-500">Produk yang terasa relevan dan menyenangkan untuk menemani aktivitas sehari-hari.</p></div>
            <div className="border-t border-slate-300 pt-5"><Leaf size={21} strokeWidth={1.4}/><h3 className="mt-5 text-sm font-semibold">Simply considered</h3><p className="mt-2 text-xs leading-6 text-slate-500">Mengutamakan kesederhanaan dan pilihan yang punya tujuan, bukan sekadar berlebihan.</p></div>
          </div>
        </div>
      </section>

      <section className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-6 px-5 py-16 sm:px-8 md:flex-row md:items-center lg:px-12">
        <div><p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-400">Find your everyday favorites</p><h2 className="mt-3 font-serif text-3xl italic tracking-tight text-slate-900">Discover the Costa edit.</h2></div>
        <Link href="/products" className="inline-flex h-11 items-center gap-3 bg-slate-950 px-5 text-xs font-semibold text-white transition hover:bg-slate-700">Explore products <ArrowUpRight size={15}/></Link>
      </section>

      <footer className="bg-[#111713] text-white"><div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-5 py-10 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-12"><p className="text-lg font-bold tracking-[0.2em]">COSTA</p><div className="flex flex-wrap gap-5 text-xs text-slate-300"><Link href="/" className="hover:text-white">Beranda</Link><Link href="/products" className="hover:text-white">Produk</Link><Link href="/categories" className="hover:text-white">Kategori</Link></div><p className="text-[10px] text-slate-500">© {new Date().getFullYear()} {name}. All rights reserved.</p></div></footer>
    </main>
  );
}
