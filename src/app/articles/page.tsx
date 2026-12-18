import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BookOpen, Clock3 } from "lucide-react";
import StorefrontNavbar from "@/components/storefront/storefront-navbar";
import { articles, articleCategories } from "@/lib/articles";

export const metadata = {
  title: "Journal & Stories | Costa",
  description: "Cerita, inspirasi, dan panduan sederhana untuk everyday living dari Costa.",
};

export default async function ArticlesPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const params = await searchParams;
  const activeCategory = articleCategories.includes(params.category ?? "") ? params.category ?? "All" : "All";
  const filtered = activeCategory === "All" ? articles : articles.filter((article) => article.category === activeCategory);
  const featured = activeCategory === "All" ? articles.find((article) => article.featured) : undefined;
  const rows = featured ? filtered.filter((article) => article.slug !== featured.slug) : filtered;

  return (
    <main className="min-h-screen bg-white text-slate-900">
      <StorefrontNavbar siteName="Costa" logoUrl=""/>
      <section className="border-b border-slate-200 bg-[#f7f7f4]">
        <div className="mx-auto max-w-[1440px] px-5 pb-14 pt-14 sm:px-8 sm:pb-20 sm:pt-20 lg:px-12">
          <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-400">The Costa Journal</p>
          <div className="mt-5 grid gap-6 md:grid-cols-[1fr_0.7fr] md:items-end">
            <h1 className="max-w-3xl font-serif text-5xl leading-[1.05] tracking-tight text-slate-950 sm:text-6xl lg:text-7xl">Stories for <span className="italic">everyday living.</span></h1>
            <p className="max-w-md text-sm leading-7 text-slate-600 md:justify-self-end">Ruang untuk menemukan inspirasi, ide, dan cerita seputar benda-benda pilihan, ruang yang nyaman, serta hal sederhana yang membuat hari terasa lebih baik.</p>
          </div>
          <div className="mt-10 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-5">
            {articleCategories.map((category) => <Link key={category} href={category === "All" ? "/articles" : `/articles?category=${encodeURIComponent(category)}`} className={`rounded-full px-4 py-2 text-[11px] font-semibold transition ${activeCategory === category ? "bg-slate-950 text-white" : "border border-slate-200 bg-white text-slate-600 hover:border-slate-400 hover:text-slate-950"}`}>{category === "All" ? "Semua cerita" : category}</Link>)}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
        {featured && <section className="mb-16">
          <div className="mb-5 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400"><BookOpen size={13}/> Editor's pick</div>
          <Link href={`/articles/${featured.slug}`} className="group grid overflow-hidden border border-slate-200 bg-white md:grid-cols-[1.12fr_0.88fr]">
            <div className="relative aspect-[5/4] overflow-hidden bg-[#eeefeb] md:aspect-auto md:min-h-[440px]">
              <Image unoptimized src={featured.image} alt={featured.imageAlt} fill sizes="(max-width: 768px) 100vw, 60vw" className="object-cover transition duration-700 group-hover:scale-[1.025]"/>
            </div>
            <div className="flex flex-col justify-center p-7 sm:p-10 lg:p-14">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">{featured.category} <span className="px-1">·</span> {featured.date}</p>
              <h2 className="mt-5 max-w-xl font-serif text-3xl leading-tight tracking-tight text-slate-950 sm:text-4xl lg:text-5xl">{featured.title}</h2>
              <p className="mt-5 max-w-lg text-sm leading-7 text-slate-600">{featured.excerpt}</p>
              <span className="mt-8 inline-flex items-center gap-2 text-xs font-semibold text-slate-950">Baca cerita <ArrowUpRight size={15}/></span>
              <span className="mt-8 flex items-center gap-2 text-[10px] text-slate-400"><Clock3 size={12}/>{featured.readTime}</span>
            </div>
          </Link>
        </section>}

        <section>
          <div className="mb-7 flex items-end justify-between gap-4">
            <div><p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400">Explore & discover</p><h2 className="mt-2 font-serif text-3xl tracking-tight text-slate-950">{activeCategory === "All" ? "Latest stories." : `${activeCategory}.`}</h2></div>
            <span className="text-[11px] text-slate-400">{filtered.length} cerita</span>
          </div>
          {rows.length ? <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((article) => <Link key={article.slug} href={`/articles/${article.slug}`} className="group">
              <div className="relative aspect-[4/3] overflow-hidden bg-[#eeefeb]"><Image unoptimized src={article.image} alt={article.imageAlt} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="object-cover transition duration-700 group-hover:scale-[1.04]"/></div>
              <div className="pt-5">
                <div className="flex items-center gap-2 text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-400"><span>{article.category}</span><span>·</span><span>{article.date}</span></div>
                <h3 className="mt-3 font-serif text-2xl leading-snug tracking-tight text-slate-950 transition group-hover:text-slate-600">{article.title}</h3>
                <p className="mt-3 line-clamp-3 text-xs leading-6 text-slate-500">{article.excerpt}</p>
                <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-4 text-[10px] text-slate-400"><span className="flex items-center gap-1.5"><Clock3 size={12}/>{article.readTime}</span><span className="inline-flex items-center gap-1 font-semibold text-slate-800">Baca artikel <ArrowRight size={13}/></span></div>
              </div>
            </Link>)}
          </div> : <p className="border border-dashed border-slate-300 px-5 py-14 text-center text-sm text-slate-500">Belum ada cerita dalam kategori ini.</p>}
        </section>
      </div>
      <footer className="border-t border-slate-200 bg-[#f7f7f4]"><div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-5 py-8 text-[10px] text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-12"><span className="font-semibold uppercase tracking-[0.18em] text-slate-900">Costa · Goods & Living</span><span>Thoughtful finds for everyday living.</span><Link href="/" className="font-semibold text-slate-800 hover:text-slate-500">Kembali ke beranda</Link></div></footer>
    </main>
  );
}
