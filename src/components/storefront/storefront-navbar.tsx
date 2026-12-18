"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Heart, Menu, Package, Search, Truck, X } from "lucide-react";
import CartDrawer from "@/components/storefront/cart-drawer";
import { UserButton, useUser } from "@clerk/nextjs";

const links = [
  { label: "Beranda", href: "#home" },
  { label: "Produk", href: "/products" },
  { label: "Promo", href: "/promo" },
  { label: "Kategori", href: "#categories" },
  { label: "Tentang", href: "#about" },
  { label: "Article", href: "/articles" },
];

export default function StorefrontNavbar({ siteName, logoUrl }: { siteName: string; logoUrl: string }) {
  const [open, setOpen] = useState(false);
  const [language, setLanguage] = useState<"id" | "en">("id");
  const [languageMenuOpen, setLanguageMenuOpen] = useState(false);
  const { isSignedIn, isLoaded } = useUser();

  const Flag = ({ code }: { code: "id" | "en" }) => code === "id" ? (
    <svg aria-label="Bendera Indonesia" role="img" viewBox="0 0 24 16" className="h-3.5 w-5 overflow-hidden rounded-[2px] shadow-[0_0_0_1px_rgba(0,0,0,0.12)]">
      <rect width="24" height="8" fill="#E31B23"/><rect y="8" width="24" height="8" fill="#fff"/>
    </svg>
  ) : (
    <svg aria-label="Bendera Inggris" role="img" viewBox="0 0 60 30" className="h-3.5 w-5 overflow-hidden rounded-[2px] shadow-[0_0_0_1px_rgba(0,0,0,0.12)]">
      <rect width="60" height="30" fill="#012169"/><path d="M0 0 60 30M60 0 0 30" stroke="#fff" strokeWidth="6"/><path d="M0 0 60 30M60 0 0 30" stroke="#C8102E" strokeWidth="2.4"/><path d="M30 0v30M0 15h60" stroke="#fff" strokeWidth="10"/><path d="M30 0v30M0 15h60" stroke="#C8102E" strokeWidth="6"/>
    </svg>
  );

  return (
    <header className="sticky top-0 z-50">
      <div className="relative flex min-h-10 items-center justify-center bg-[#111111] px-3 py-2 text-center text-[10px] font-medium tracking-wide text-white sm:px-5 sm:text-xs">
        <div className="flex items-center gap-2">
          <Truck size={15} strokeWidth={1.7} />
          <span>Temukan pilihan favoritmu dan nikmati pengalaman belanja yang nyaman bersama Costa.</span>
        </div>
        <div className="absolute right-3 top-1/2 hidden -translate-y-1/2 sm:block">
          <button type="button" aria-label="Pilih bahasa" aria-expanded={languageMenuOpen} onClick={() => setLanguageMenuOpen(!languageMenuOpen)} className="flex items-center gap-2 rounded-full px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-white/10">
            <Flag code={language}/><span>{language.toUpperCase()}</span><span className="text-[9px] opacity-70">▾</span>
          </button>
          {languageMenuOpen && <div className="absolute right-0 top-full z-50 mt-2 min-w-36 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 text-slate-800 shadow-lg">
            <button type="button" onClick={() => { setLanguage("id"); setLanguageMenuOpen(false); }} className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-xs hover:bg-slate-50"><Flag code="id"/> Indonesia {language === "id" && <span className="ml-auto">✓</span>}</button>
            <button type="button" onClick={() => { setLanguage("en"); setLanguageMenuOpen(false); }} className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-xs hover:bg-slate-50"><Flag code="en"/> English {language === "en" && <span className="ml-auto">✓</span>}</button>
          </div>}
        </div>
      </div>

      <div className="border-b border-white/60 bg-white/65 shadow-[0_8px_30px_rgba(15,23,42,0.04)] backdrop-blur-2xl backdrop-saturate-150">
        <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12">
          <Link href="/" className="group flex flex-col items-start leading-none" aria-label="Costa home">
            <span className="text-[30px] font-black tracking-[-0.055em] text-black">costa</span>
            <span className="mt-1.5 text-[9px] font-normal tracking-[0.16em] text-black">goods & living</span>
          </Link>

          <nav className="hidden items-center gap-9 md:flex">
            {links.map((link) => <Link key={link.label} href={link.href} className="text-[13px] font-semibold tracking-normal text-slate-700 transition hover:text-slate-950">{link.label}</Link>)}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <form action="/" method="get" className="relative mr-1">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input name="q" aria-label="Cari produk" placeholder="Cari produk..." className="h-10 w-40 rounded-full border border-slate-200 bg-slate-50 pl-9 pr-4 text-xs text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:bg-white lg:w-48" />
            </form>
            <CartDrawer />
            {isLoaded && (isSignedIn ? <UserButton>
              <UserButton.MenuItems>
                <UserButton.Link label="Transaksi Saya" labelIcon={<Package size={16} />} href="/account/orders" />
                <UserButton.Link label="My Favorite" labelIcon={<Heart size={16} />} href="/account/favorites" />
              </UserButton.MenuItems>
            </UserButton> : <Link href="/sign-in" className="rounded-full bg-slate-950 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-700">Masuk</Link>)}
          </div>

          <button type="button" onClick={() => setOpen(!open)} aria-label={open ? "Tutup menu" : "Buka menu"} className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 text-slate-700 md:hidden">{open ? <X size={19}/> : <Menu size={19}/>}</button>
        </div>
      </div>

      {open && <div className="border-t border-slate-100 bg-white px-5 pb-5 pt-3 md:hidden">
        <nav className="flex flex-col">{links.map((link) => <Link key={link.label} href={link.href} onClick={() => setOpen(false)} className="border-b border-slate-100 py-3 text-sm font-semibold tracking-normal text-slate-700">{link.label}</Link>)}</nav>
        <form action="/" method="get" className="relative mt-4"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input name="q" placeholder="Cari produk..." className="h-11 w-full rounded-full border border-slate-200 bg-slate-50 pl-9 pr-4 text-sm outline-none focus:border-slate-400"/></form>
        <div className="mt-4 flex items-center justify-between">
          <label className="flex items-center gap-2 text-xs font-medium text-slate-600">Bahasa
            <select aria-label="Pilih bahasa" value={language} onChange={(event) => setLanguage(event.target.value as "id" | "en")} className="rounded-md border border-slate-200 bg-white px-2 py-2 text-xs font-semibold text-slate-800">
              <option value="id">Indonesia</option><option value="en">English</option>
            </select>
          </label>
          {isSignedIn ? <div className="flex items-center gap-3"><UserButton>
            <UserButton.MenuItems>
              <UserButton.Link label="Transaksi Saya" labelIcon={<Package size={16} />} href="/account/orders" />
            </UserButton.MenuItems>
          </UserButton><span className="text-xs text-slate-500">Akun saya</span></div> : <Link href="/sign-in" className="flex items-center justify-center gap-2 rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white">Masuk <ArrowRight size={15}/></Link>}
        </div>
      </div>}
    </header>
  );
}
