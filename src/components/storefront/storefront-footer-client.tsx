"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Instagram, Facebook, Youtube, Music2, MessageCircle, Mail } from "lucide-react";

type Language = "id" | "en";

const copy = {
  id: {
    description: "Pilihan yang terasa tepat untuk menemani keseharian.",
    explore: "Jelajahi",
    home: "Beranda",
    products: "Produk",
    categories: "Kategori",
    offers: "Promo",
    about: "Tentang kami",
    journal: "Artikel",
    online: "Costa online",
    account: "Akun saya",
    rights: "Hak cipta dilindungi.",
    tagline: "Goods & Living",
  },
  en: {
    description: "Thoughtful finds for everyday living.",
    explore: "Explore",
    home: "Home",
    products: "Shop",
    categories: "Categories",
    offers: "Offers",
    about: "About us",
    journal: "Journal",
    online: "Costa online",
    account: "My account",
    rights: "All rights reserved.",
    tagline: "Goods & Living",
  },
};

type FooterContacts = {
  whatsappNumber?: string;
  instagramUrl?: string;
  tiktokUrl?: string;
  facebookUrl?: string;
  youtubeUrl?: string;
  contactEmail?: string;
};

export default function StorefrontFooterClient({ siteName = "Costa", contacts }: { siteName?: string; contacts: FooterContacts }) {
  const socialLinks = [
    ...(contacts.whatsappNumber ? [{ label: "WhatsApp", href: `https://wa.me/${contacts.whatsappNumber.replace(/\\D/g, "")}`, Icon: MessageCircle }] : []),
    ...(contacts.instagramUrl ? [{ label: "Instagram", href: contacts.instagramUrl.startsWith("http") ? contacts.instagramUrl : `https://instagram.com/${contacts.instagramUrl.replace(/^@/, "")}`, Icon: Instagram }] : []),
    ...(contacts.tiktokUrl ? [{ label: "TikTok", href: contacts.tiktokUrl.startsWith("http") ? contacts.tiktokUrl : `https://tiktok.com/@${contacts.tiktokUrl.replace(/^@/, "")}`, Icon: Music2 }] : []),
    ...(contacts.facebookUrl ? [{ label: "Facebook", href: contacts.facebookUrl.startsWith("http") ? contacts.facebookUrl : `https://facebook.com/${contacts.facebookUrl.replace(/^@/, "")}`, Icon: Facebook }] : []),
    ...(contacts.youtubeUrl ? [{ label: "YouTube", href: contacts.youtubeUrl.startsWith("http") ? contacts.youtubeUrl : `https://youtube.com/@${contacts.youtubeUrl.replace(/^@/, "")}`, Icon: Youtube }] : []),
    ...(contacts.contactEmail ? [{ label: "Email", href: `mailto:${contacts.contactEmail}`, Icon: Mail }] : []),
  ];
  const [language, setLanguage] = useState<Language>("id");
  const t = copy[language];

  useEffect(() => {
    const syncLanguage = (event?: Event) => {
      const detail = event instanceof CustomEvent ? event.detail : null;
      const saved = detail === "id" || detail === "en"
        ? detail
        : window.localStorage.getItem("costa-storefront-language");
      if (saved === "id" || saved === "en") setLanguage(saved);
    };

    syncLanguage();
    window.addEventListener("costa-language-change", syncLanguage);
    window.addEventListener("storage", syncLanguage);
    return () => {
      window.removeEventListener("costa-language-change", syncLanguage);
      window.removeEventListener("storage", syncLanguage);
    };
  }, []);

  return (
    <footer className="bg-[#111713] text-white">
      <div className="mx-auto max-w-[1440px] px-5 pb-7 pt-12 sm:px-8 lg:px-12">
        <div className="grid gap-10 border-b border-white/15 pb-10 sm:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Link href="/" className="inline-block text-2xl font-black tracking-[-0.055em]">{siteName.toLowerCase()}</Link>
            <p className="mt-3 max-w-xs text-xs leading-6 text-slate-400">{t.description}</p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">{t.explore}</p>
            <div className="mt-4 grid grid-cols-2 gap-x-5 gap-y-3 text-xs text-slate-300">
              <Link href="/" className="transition hover:text-white">{t.home}</Link>
              <Link href="/products" className="transition hover:text-white">{t.products}</Link>
              <Link href="/categories" className="transition hover:text-white">{t.categories}</Link>
              <Link href="/promo" className="transition hover:text-white">{t.offers}</Link>
              <Link href="/about" className="transition hover:text-white">{t.about}</Link>
              <Link href="/articles" className="transition hover:text-white">{t.journal}</Link>
            </div>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">{t.online}</p>
            <div className="mt-4 flex flex-col items-start gap-3 text-xs text-slate-300">
              <Link href="/sign-in" className="inline-flex items-center gap-2 transition hover:text-white">{t.account} <ArrowUpRight size={13}/></Link>
              {socialLinks.map(({ label, href, Icon }) => (
                <a key={label} href={href} target={href.startsWith("mailto:") ? undefined : "_blank"} rel="noreferrer" className="inline-flex items-center gap-2 transition hover:text-white">
                  <Icon size={14}/> {label}
                </a>
              ))}
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-2 pt-5 text-[10px] text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} {siteName}. {t.rights}</span>
          <span>{t.tagline}</span>
        </div>
      </div>
    </footer>
  );
}
