"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Heart, Menu, Package, Search, Truck, X, ChevronDown, UserRound } from "lucide-react";
import CartDrawer from "@/components/storefront/cart-drawer";
import { UserButton, useUser } from "@clerk/nextjs";

type Language = "id" | "en";

const copy = {
  id: {
    announcement: "Temukan pilihan favoritmu dan nikmati pengalaman belanja yang nyaman bersama Costa.",
    links: ["Beranda", "Produk", "Promo", "Kategori", "Tentang", "Artikel", "Bantuan"],
    search: "Cari produk...",
    login: "Masuk",
    language: "Bahasa",
    orders: "Transaksi Saya",
    favorites: "Favorit Saya",
    account: "Akun saya",
    profile: "Detail profil",
  },
  en: {
    announcement: "Discover thoughtful finds and enjoy a more considered shopping experience with Costa.",
    links: ["Home", "Shop", "Offers", "Categories", "About", "Journal", "Help"],
    search: "Search products...",
    login: "Sign in",
    language: "Language",
    orders: "My Orders",
    favorites: "My Favorites",
    account: "My account",
    profile: "Profile details",
  },
};

const linkTargets = ["/", "/products", "/promo", "/categories", "/about", "/articles", "/help"];

function Flag({ code }: { code: Language }) {
  return code === "id" ? (
    <svg aria-label="Indonesian flag" role="img" viewBox="0 0 24 16" className="h-3.5 w-5 shrink-0 overflow-hidden rounded-[2px] shadow-[0_0_0_1px_rgba(0,0,0,0.12)]">
      <rect width="24" height="8" fill="#E31B23"/><rect y="8" width="24" height="8" fill="#fff"/>
    </svg>
  ) : (
    <svg aria-label="United Kingdom flag" role="img" viewBox="0 0 60 30" className="h-3.5 w-5 shrink-0 overflow-hidden rounded-[2px] shadow-[0_0_0_1px_rgba(0,0,0,0.12)]">
      <rect width="60" height="30" fill="#012169"/><path d="M0 0 60 30M60 0 0 30" stroke="#fff" strokeWidth="6"/><path d="M0 0 60 30M60 0 0 30" stroke="#C8102E" strokeWidth="2.4"/><path d="M30 0v30M0 15h60" stroke="#fff" strokeWidth="10"/><path d="M30 0v30M0 15h60" stroke="#C8102E" strokeWidth="6"/>
    </svg>
  );
}

export default function StorefrontNavbar({ siteName, logoUrl }: { siteName: string; logoUrl: string }) {
  const [open, setOpen] = useState(false);
  const [language, setLanguage] = useState<Language>("id");
  const [languageMenuOpen, setLanguageMenuOpen] = useState(false);
  const { isSignedIn, isLoaded } = useUser();
  const t = copy[language];

  useEffect(() => {
    const saved = window.localStorage.getItem("costa-storefront-language");
    if (saved === "id" || saved === "en") setLanguage(saved);
  }, []);

  const changeLanguage = (next: Language) => {
    setLanguage(next);
    window.localStorage.setItem("costa-storefront-language", next);
    window.dispatchEvent(new CustomEvent("costa-language-change", { detail: next }));
    setLanguageMenuOpen(false);
  };

  const LanguagePicker = ({ mobile = false }: { mobile?: boolean }) => (
    <div className="relative">
      <button type="button" aria-label={t.language} aria-expanded={languageMenuOpen} onClick={() => setLanguageMenuOpen((value) => !value)}
        className={`flex h-8 items-center gap-2 rounded-full px-2.5 text-[11px] font-semibold transition ${mobile ? "border border-white/15 bg-white/10 text-white hover:bg-white/15" : "text-white hover:bg-white/10"}`}>
        <Flag code={language}/><span>{language.toUpperCase()}</span><ChevronDown size={12} className={`transition ${languageMenuOpen ? "rotate-180" : ""}`}/>
      </button>
      {languageMenuOpen && <div className="absolute right-0 top-full z-[100] mt-2 min-w-36 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 text-slate-800 shadow-xl">
        <button type="button" onClick={() => changeLanguage("id")} className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-xs transition hover:bg-slate-50"><Flag code="id"/> Indonesia {language === "id" && <span className="ml-auto">✓</span>}</button>
        <button type="button" onClick={() => changeLanguage("en")} className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-xs transition hover:bg-slate-50"><Flag code="en"/> English {language === "en" && <span className="ml-auto">✓</span>}</button>
      </div>}
    </div>
  );

  return (
    <header className="sticky top-0 z-50">
      <div className="relative z-[60] flex min-h-10 items-center justify-between gap-3 bg-[#111111] px-3 py-2 text-[10px] font-medium tracking-wide text-white sm:justify-center sm:px-5 sm:text-xs">
        <div className="flex min-w-0 items-center gap-2 sm:mx-auto">
          <Truck size={15} strokeWidth={1.7} className="shrink-0"/>
          <span className="line-clamp-1">{t.announcement}</span>
        </div>
        <div className="shrink-0 sm:absolute sm:right-3 sm:top-1/2 sm:-translate-y-1/2">
          <LanguagePicker mobile/>
        </div>
      </div>

      <div className="relative z-10 border-b border-white/60 bg-white/90 shadow-[0_8px_30px_rgba(15,23,42,0.04)] backdrop-blur-2xl backdrop-saturate-150">
        <div className="mx-auto flex h-[68px] max-w-[1440px] items-center justify-between px-4 sm:h-[76px] sm:px-8 lg:px-12">
          <Link href="/" className="group flex flex-col items-start leading-none" aria-label={`${siteName} home`}>
            <span className="text-[30px] font-black tracking-[-0.055em] text-black">costa</span>
            <span className="mt-1.5 text-[9px] font-normal tracking-[0.16em] text-black">goods & living</span>
          </Link>

          <nav className="hidden items-center gap-7 lg:flex">
            {linkTargets.map((href, index) => <Link key={href} href={href} className="text-[13px] font-semibold tracking-normal text-slate-700 transition hover:text-slate-950">{t.links[index]}</Link>)}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <form action="/products" method="get" role="search" className="relative mr-1">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
              <input name="q" type="search" aria-label={t.search} placeholder={t.search} autoComplete="off" className="h-10 w-40 rounded-full border border-slate-200 bg-slate-50 pl-9 pr-10 text-xs text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:bg-white lg:w-48"/><button type="submit" aria-label={t.search} className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-200 hover:text-slate-950"><ArrowRight size={14}/></button>
            </form>
            <CartDrawer/>
            {isLoaded && (isSignedIn ? <UserButton>
              <UserButton.MenuItems>
                <UserButton.Link label={t.profile} labelIcon={<UserRound size={16}/>} href="/account/profile"/>
                <UserButton.Link label={t.orders} labelIcon={<Package size={16}/>} href="/account/orders"/>
                <UserButton.Link label={t.favorites} labelIcon={<Heart size={16}/>} href="/account/favorites"/>
              </UserButton.MenuItems>
            </UserButton> : <Link href="/sign-in" className="rounded-full bg-slate-950 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-700">{t.login}</Link>)}
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <CartDrawer/>
            <button type="button" onClick={() => setOpen((value) => !value)} aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 text-slate-700">{open ? <X size={19}/> : <Menu size={19}/>}</button>
          </div>
        </div>
      </div>

      {open && <div className="max-h-[calc(100dvh-7rem)] overflow-y-auto border-t border-slate-100 bg-white px-5 pb-6 pt-2 shadow-xl md:hidden">
        <nav className="flex flex-col">
          {linkTargets.map((href,index) => <Link key={href} href={href} onClick={() => setOpen(false)} className="border-b border-slate-100 py-3.5 text-sm font-semibold tracking-normal text-slate-700 transition hover:text-slate-950">{t.links[index]}</Link>)}
        </nav>
        <form action="/products" method="get" role="search" className="relative mt-4">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
          <input name="q" type="search" placeholder={t.search} aria-label={t.search} autoComplete="off" className="h-11 w-full rounded-full border border-slate-200 bg-slate-50 pl-9 pr-12 text-sm outline-none focus:border-slate-400"/><button type="submit" aria-label={t.search} className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-200 hover:text-slate-950"><ArrowRight size={15}/></button>
        </form>
        <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <span className="text-xs font-medium text-slate-500">{t.language}</span>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => changeLanguage("id")} className={`flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold ${language === "id" ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 text-slate-600"}`}><Flag code="id"/> ID</button>
            <button type="button" onClick={() => changeLanguage("en")} className={`flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold ${language === "en" ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 text-slate-600"}`}><Flag code="en"/> EN</button>
          </div>
        </div>
        <div className="mt-5 border-t border-slate-100 pt-4">
          {isLoaded && (isSignedIn ? <div className="flex items-center gap-3"><UserButton/><span className="text-xs text-slate-500">{t.account}</span></div> : <Link href="/sign-in" onClick={() => setOpen(false)} className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-slate-950 px-6 text-sm font-semibold text-white transition hover:bg-slate-700">{t.login}<ArrowRight size={15}/></Link>)}
        </div>
      </div>}
    </header>
  );
}
