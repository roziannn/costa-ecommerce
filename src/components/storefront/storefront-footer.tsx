import Link from "next/link";
import { ArrowUpRight, Instagram } from "lucide-react";

export default function StorefrontFooter({ siteName = "Costa" }: { siteName?: string }) {
  return (
    <footer className="bg-[#111713] text-white">
      <div className="mx-auto max-w-[1440px] px-5 pb-7 pt-12 sm:px-8 lg:px-12">
        <div className="grid gap-10 border-b border-white/15 pb-10 sm:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Link href="/" className="inline-block text-2xl font-black tracking-[-0.055em]">{siteName.toLowerCase()}</Link>
            <p className="mt-3 max-w-xs text-xs leading-6 text-slate-400">Thoughtful finds for everyday living. Pilihan yang terasa tepat untuk menemani keseharian.</p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">Jelajahi</p>
            <div className="mt-4 grid grid-cols-2 gap-x-5 gap-y-3 text-xs text-slate-300">
              <Link href="/" className="transition hover:text-white">Beranda</Link>
              <Link href="/products" className="transition hover:text-white">Produk</Link>
              <Link href="/categories" className="transition hover:text-white">Kategori</Link>
              <Link href="/promo" className="transition hover:text-white">Promo</Link>
              <Link href="/about" className="transition hover:text-white">Tentang kami</Link>
              <Link href="/articles" className="transition hover:text-white">Artikel</Link>
            </div>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">Costa online</p>
            <div className="mt-4 flex flex-col items-start gap-3 text-xs text-slate-300">
              <Link href="/sign-in" className="inline-flex items-center gap-2 transition hover:text-white">Akun saya <ArrowUpRight size={13}/></Link>
              <span className="inline-flex items-center gap-2"><Instagram size={14}/> @costa.store</span>
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-2 pt-5 text-[10px] text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} {siteName}. All rights reserved.</span>
          <span>Goods & Living</span>
        </div>
      </div>
    </footer>
  );
}
