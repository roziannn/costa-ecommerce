"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ChevronDown, Search } from "lucide-react";

type Faq = { id: string; category: string; question: string; answer: string };

function normalize(value: string) {
  return value
    .toLocaleLowerCase("id-ID")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function highlightMatches(text: string, query: string): ReactNode {
  const terms = normalize(query).split(/\\s+/).filter(Boolean);
  if (!terms.length) return text;

  const pattern = terms.join("|");
  const parts = text.split(new RegExp(`(${pattern})`, "gi"));

  return parts.map((part, index) =>
    terms.includes(normalize(part)) ? (
      <mark key={index} className="rounded-sm bg-slate-200 px-0.5 text-slate-900">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}

function getSearchScore(faq: Faq, query: string) {"))
    .join("|");
  const parts = text.split(new RegExp(`(${pattern})`, "gi"));

  return parts.map((part, index) =>
    terms.some((term) => part.toLocaleLowerCase("id-ID") === term.toLocaleLowerCase("id-ID")) ? (
      <mark key={index} className="rounded-sm bg-slate-200 px-0.5 text-slate-900">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}

function getSearchScore(faq: Faq, query: string) {
  const question = normalize(faq.question);
  const answer = normalize(faq.answer);
  const searchableText = `${question} ${answer}`;
  const normalizedQuery = normalize(query);

  if (!normalizedQuery) return 1;
  if (question.includes(normalizedQuery)) return 100;
  if (answer.includes(normalizedQuery)) return 60;

  const terms = normalizedQuery.split(/\s+/).filter(Boolean);
  if (!terms.length || !terms.every((term) => searchableText.includes(term))) return 0;

  return terms.reduce((score, term) => {
    if (question.includes(term)) return score + 10;
    if (answer.includes(term)) return score + 3;
    return score;
  }, 0);
}

export default function HelpFaqList({ faqs }: { faqs: Faq[] }) {
  const [query, setQuery] = useState("");
  const results = useMemo(() => {
    const normalizedQuery = query.trim();
    return faqs
      .map((faq, index) => ({ faq, index, score: getSearchScore(faq, normalizedQuery) }))
      .filter((result) => !normalizedQuery || result.score > 0)
      .sort((a, b) => b.score - a.score || a.index - b.index)
      .map(({ faq }) => faq);
  }, [faqs, query]);

  const groups = useMemo(() => {
    return Array.from(new Set(results.map((faq) => faq.category))).map((category) => ({
      title: category,
      items: results.filter((faq) => faq.category === category),
    }));
  }, [results]);

  return <>
    <form
      className="relative mx-auto mt-9 max-w-xl"
      role="search"
      onSubmit={(event) => event.preventDefault()}
    >
      <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"/>
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Cari berdasarkan pertanyaan atau jawaban..."
        aria-label="Cari bantuan berdasarkan pertanyaan atau jawaban"
        className="h-13 w-full rounded-full border border-slate-200 bg-white pl-11 pr-5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-slate-400"
      />
    </form>
    <section className="mx-auto max-w-[1000px] px-5 py-14 text-left sm:px-8 sm:py-20">
      {query.trim() && <p className="mb-6 text-xs text-slate-500">{results.length} hasil ditemukan</p>}
      {groups.length ? groups.map((group) => <div key={group.title} className="mb-12">
        <h2 className="mb-5 font-serif text-2xl italic tracking-tight text-slate-900">{group.title}</h2>
        <div className="divide-y divide-slate-200 border-y border-slate-200">
          {group.items.map((item) => <details key={item.id} className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-5 py-5 text-left text-sm font-medium text-slate-800 marker:content-none">
              {highlightMatches(item.question, query)}
              <ChevronDown size={17} className="shrink-0 text-slate-400 transition group-open:rotate-180"/>
            </summary>
            <p className="max-w-3xl whitespace-pre-line pb-5 pr-8 text-sm leading-7 text-slate-600">{highlightMatches(item.answer, query)}</p>
          </details>)}
        </div>
      </div>) : <div className="py-16 text-center">
        <p className="text-sm font-medium text-slate-800">{query.trim() ? "Pertanyaan belum ditemukan." : "Informasi bantuan sedang disiapkan."}</p>
        <p className="mt-2 text-sm text-slate-500">{query.trim() ? "Coba kata kunci lain yang terdapat pada pertanyaan atau jawaban, atau hubungi tim Costa." : "Silakan kembali lagi nanti."}</p>
      </div>}
    </section>
  </>;
}
