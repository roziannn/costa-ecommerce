"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Search } from "lucide-react";

type Faq = { id: string; category: string; question: string; answer: string };
export default function HelpFaqList({ faqs }: { faqs: Faq[] }) {
  const [query, setQuery] = useState("");
  const groups = useMemo(() => {
    const filtered = faqs.filter((faq) => !query.trim() || `${faq.category} ${faq.question} ${faq.answer}`.toLowerCase().includes(query.trim().toLowerCase()));
    return Array.from(new Set(filtered.map((faq) => faq.category))).map((category) => ({
      title: category,
      items: filtered.filter((faq) => faq.category === category),
    }));
  }, [faqs, query]);
  return <>
    <div className="relative mx-auto mt-9 max-w-xl">
      <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"/>
      <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari pertanyaan atau topik..." aria-label="Cari bantuan" className="h-13 w-full rounded-full border border-slate-200 bg-white pl-11 pr-5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-slate-400"/>
    </div>
    <section className="mx-auto max-w-[1000px] px-5 py-14 sm:px-8 sm:py-20">
      {groups.length ? groups.map((group) => <div key={group.title} className="mb-12">
        <h2 className="mb-5 font-serif text-2xl italic tracking-tight text-slate-900">{group.title}</h2>
        <div className="divide-y divide-slate-200 border-y border-slate-200">
          {group.items.map((item) => <details key={item.id} className="group py-1">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-5 py-5 text-left text-sm font-medium text-slate-800 marker:content-none">{item.question}<ChevronDown size={17} className="shrink-0 text-slate-400 transition group-open:rotate-180"/></summary>
            <p className="max-w-3xl whitespace-pre-line pb-5 pr-8 text-sm leading-7 text-slate-600">{item.answer}</p>
          </details>)}
        </div>
      </div>) : <div className="py-16 text-center"><p className="text-sm font-medium text-slate-800">{query ? "Pertanyaan belum ditemukan." : "Informasi bantuan sedang disiapkan."}</p><p className="mt-2 text-sm text-slate-500">{query ? "Coba kata kunci lain atau hubungi tim Costa." : "Silakan kembali lagi nanti."}</p></div>}
    </section>
  </>;
}
