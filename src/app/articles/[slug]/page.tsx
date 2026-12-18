import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Clock3 } from "lucide-react";
import { notFound } from "next/navigation";
import StorefrontNavbar from "@/components/storefront/storefront-navbar";
import { articles } from "@/lib/articles";

export function generateStaticParams() {
  return articles.map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = articles.find((item) => item.slug === slug);
  return article ? { title: `${article.title} | Costa Journal`, description: article.excerpt } : { title: "Article | Costa" };
}

export default async function ArticleDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = articles.find((item) => item.slug === slug);
  if (!article) notFound();
  const related = articles.filter((item) => item.slug !== article.slug && item.category === article.category).slice(0, 2);
  const recommendations = related.length ? related : articles.filter((item) => item.slug !== article.slug).slice(0, 2);

  return (
    <main className="min-h-screen bg-white text-slate-900">
      <StorefrontNavbar siteName="Costa" logoUrl=""/>
      <article>
        <header className="mx-auto max-w-4xl px-5 pb-10 pt-12 text-center sm:pt-16">
          <Link href="/articles" className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400 transition hover:text-slate-900"><ArrowLeft size={13}/> The Costa Journal</Link>
          <p className="mt-9 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">{article.category} <span className="px-1">·</span> {article.date}</p>
          <h1 className="mx-auto mt-5 max-w-3xl font-serif text-4xl leading-[1.12] tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">{article.title}</h1>
          <p className="mx-auto mt-6 max-w-2xl text-sm leading-7 text-slate-600">{article.excerpt}</p>
          <div className="mt-6 flex items-center justify-center gap-2 text-[10px] text-slate-400"><Clock3 size={12}/>{article.readTime}</div>
        </header>
        <div className="relative mx-auto aspect-[16/9] max-h-[620px] max-w-[1440px] overflow-hidden bg-[#eeefeb] sm:mx-8 lg:mx-auto lg:w-[calc(100%-6rem)]"><Image unoptimized src={article.image} alt={article.imageAlt} fill priority sizes="100vw" className="object-cover"/></div>
        <div className="mx-auto max-w-2xl px-5 py-12 sm:py-16">
          <p className="font-serif text-xl leading-9 text-slate-800">{article.intro}</p>
          <div className="mt-10 space-y-10">
            {article.sections.map((section) => <section key={section.heading}><h2 className="font-serif text-2xl tracking-tight text-slate-950">{section.heading}</h2><div className="mt-4 space-y-4">{section.paragraphs.map((paragraph,index)=><p key={index} className="text-sm leading-8 text-slate-600">{paragraph}</p>)}</div></section>)}
          </div>
          <div className="mt-14 border-y border-slate-200 py-6"><Link href="/articles" className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 hover:text-slate-500"><ArrowLeft size={14}/> Kembali ke semua cerita</Link></div>
        </div>
      </article>
      <section className="bg-[#f7f7f4] px-5 py-14 sm:px-8 sm:py-16 lg:px-12">
        <div className="mx-auto max-w-[1440px]"><div className="mb-7 flex items-end justify-between"><div><p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">Keep exploring</p><h2 className="mt-2 font-serif text-3xl text-slate-950">More stories.</h2></div><Link href="/articles" className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800">Semua artikel <ArrowRight size={14}/></Link></div>
          <div className="grid gap-6 sm:grid-cols-2">{recommendations.map((item)=><Link key={item.slug} href={`/articles/${item.slug}`} className="group grid grid-cols-[120px_1fr] gap-4 sm:grid-cols-[180px_1fr]"><div className="relative aspect-[4/3] overflow-hidden bg-white"><Image unoptimized src={item.image} alt={item.imageAlt} fill sizes="180px" className="object-cover transition duration-500 group-hover:scale-105"/></div><div className="py-1"><p className="text-[9px] font-semibold uppercase tracking-[0.15em] text-slate-400">{item.category}</p><h3 className="mt-2 font-serif text-xl leading-snug text-slate-950">{item.title}</h3><p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-500">{item.excerpt}</p><span className="mt-3 inline-flex items-center gap-1 text-[10px] font-semibold">Baca <ArrowRight size={12}/></span></div></Link>)}</div>
        </div>
      </section>
      <footer className="border-t border-slate-200 bg-white"><div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-5 py-8 text-[10px] text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-12"><span className="font-semibold uppercase tracking-[0.18em] text-slate-900">Costa · Goods & Living</span><Link href="/" className="font-semibold text-slate-800 hover:text-slate-500">Kembali ke beranda</Link></div></footer>
    </main>
  );
}
