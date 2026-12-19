import Link from "next/link";
import { and, asc, eq } from "drizzle-orm";
import { MessageCircle } from "lucide-react";
import { db } from "@/db/client";
import { helpFaqs, stores, storeSettings } from "@/db/schema";
import StorefrontNavbar from "@/components/storefront/storefront-navbar";
import StorefrontFooter from "@/components/storefront/storefront-footer";
import HelpFaqList from "@/components/storefront/help-faq-list";

export default async function HelpPage() {
  const [store] = await db.select({ id: stores.id, name: stores.name }).from(stores)
    .where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  const [brandRecord] = store ? await db.select({ settingValue: storeSettings.settingValue }).from(storeSettings)
    .where(and(eq(storeSettings.storeId, store.id), eq(storeSettings.settingKey, "admin_preferences"))).limit(1) : [];
  const brand = (brandRecord?.settingValue ?? {}) as { siteName?: string; logoUrl?: string };
  const name = brand.siteName || store?.name || "Costa";
  const faqs = store ? await db.select({ id: helpFaqs.id, category: helpFaqs.category, question: helpFaqs.question, answer: helpFaqs.answer })
    .from(helpFaqs).where(and(eq(helpFaqs.storeId, store.id), eq(helpFaqs.isActive, true))).orderBy(asc(helpFaqs.sortOrder), asc(helpFaqs.createdAt)) : [];

  return <main className="min-h-screen bg-white text-slate-900">
    <StorefrontNavbar siteName={name} logoUrl={brand.logoUrl || ""}/>
    <section className="bg-[#f7f8f6]">
      <div className="mx-auto max-w-[1100px] px-5 py-16 text-center sm:px-8 sm:py-24">
        <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-400">Costa customer care</p>
        <h1 className="mt-4 font-serif text-5xl italic leading-[1.08] tracking-tight text-slate-950 sm:text-7xl">Ada yang bisa kami bantu?</h1>
        <p className="mx-auto mt-6 max-w-xl text-sm leading-7 text-slate-600 sm:text-base">Temukan jawaban seputar pemesanan, pembayaran, pengiriman, dan pengalaman belanja bersama Costa.</p>
        <HelpFaqList faqs={faqs}/>
      </div>
    </section>
    <section className="bg-[#f3f4f1]">
      <div className="mx-auto flex max-w-[1000px] flex-col gap-6 px-5 py-12 sm:px-8 md:flex-row md:items-center md:justify-between">
        <div><p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-400">Need a hand?</p><h2 className="mt-3 font-serif text-3xl italic tracking-tight text-slate-900">Belum menemukan jawaban?</h2><p className="mt-2 text-sm leading-6 text-slate-600">Tim Costa siap membantu menjawab pertanyaanmu.</p></div>
        <Link href="https://www.instagram.com/costa.store/" target="_blank" rel="noreferrer" className="inline-flex h-11 shrink-0 items-center justify-center gap-3 bg-slate-950 px-5 text-xs font-semibold text-white transition hover:bg-slate-700">Hubungi Costa <MessageCircle size={15}/></Link>
      </div>
    </section>
    <StorefrontFooter siteName={name}/>
  </main>;
}
