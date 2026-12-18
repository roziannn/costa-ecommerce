import Link from "next/link";
import { and, desc, eq, count } from "drizzle-orm";
import { Plus, FileText, ExternalLink, Search } from "lucide-react";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/db/client";
import { articles, articleCategories, stores } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { deleteArticle } from "./actions";
import AdminFlashMessage from "@/components/admin/admin-flash-message";
import ArticleCategoryManager from "@/components/admin/article-category-manager";

async function getStoreId() {
 const {userId}=await auth();
 if(userId)return (await requireStorePermission("products.read")).store.id;
 if(!(await getDemoAdminSession()))redirect("/admin-login");
 const [store]=await db.select({id:stores.id}).from(stores).where(and(eq(stores.slug,"costa-demo"),eq(stores.status,"active"))).limit(1);
 if(!store)throw new Error("Store not found.");
 return store.id;
}
export default async function ArticlesAdminPage({searchParams}:{searchParams:Promise<{saved?:string;deleted?:string;error?:string}>}) {
 const [storeId,params]=await Promise.all([getStoreId(),searchParams]);
 const [rows,categories]=await Promise.all([
  db.select().from(articles).where(eq(articles.storeId,storeId)).orderBy(desc(articles.updatedAt)),
  db.select().from(articleCategories).where(eq(articleCategories.storeId,storeId)).orderBy(articleCategories.name),
 ]);
 const published=rows.filter(x=>x.status==="published").length;
 return <div className="space-y-5">
  <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-xl font-semibold tracking-tight text-foreground">Articles</h1><p className="mt-1 text-xs text-muted-foreground">Kelola artikel, cerita, dan inspirasi untuk The Costa Journal.</p></div><div className="flex flex-wrap items-center gap-2"><ArticleCategoryManager categories={categories}/><Link href="/admin/articles/new" className={buttonVariants()}><Plus size={15}/> Tulis artikel</Link></div></div>
  {params.saved&&<AdminFlashMessage message="Artikel berhasil disimpan."/>}{params.deleted&&<AdminFlashMessage message="Artikel berhasil dihapus."/>}{params.error&&<AdminFlashMessage variant="error" message={params.error==="duplicate"?"URL artikel sudah digunakan.":"Terjadi kesalahan saat memproses artikel."}/>}
  <div className="grid gap-3 sm:grid-cols-3"><Card className="p-4"><p className="text-xs text-muted-foreground">Total artikel</p><p className="mt-2 text-2xl font-semibold">{rows.length}</p></Card><Card className="p-4"><p className="text-xs text-muted-foreground">Published</p><p className="mt-2 text-2xl font-semibold">{published}</p></Card><Card className="p-4"><p className="text-xs text-muted-foreground">Draft</p><p className="mt-2 text-2xl font-semibold">{rows.length-published}</p></Card></div>
  <Card className="overflow-hidden">
   <div className="flex items-center justify-between border-b border-border px-5 py-4"><div><h2 className="text-sm font-semibold">Semua artikel</h2><p className="mt-1 text-[11px] text-muted-foreground">{rows.length} artikel tersimpan</p></div><Link href="/articles" target="_blank" className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground">Lihat journal <ExternalLink size={13}/></Link></div>
   {rows.length?<div className="divide-y divide-border">{rows.map(article=><div key={article.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
    <div className="flex min-w-0 items-center gap-3"><div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted text-muted-foreground">{article.coverImage?<img src={article.coverImage} alt="" className="h-full w-full object-cover"/>:<FileText size={18}/>}</div><div className="min-w-0"><Link href={`/admin/articles/${article.id}`} className="block truncate text-sm font-semibold text-foreground hover:underline">{article.title}</Link><p className="mt-1 truncate text-[11px] text-muted-foreground">{article.category} · /articles/{article.slug}</p></div></div>
    <div className="flex items-center gap-3 sm:shrink-0"><span className="text-[11px] text-muted-foreground">{new Intl.DateTimeFormat("id-ID",{dateStyle:"medium"}).format(article.updatedAt)}</span><Badge variant={article.status==="published"?"success":"warning"}>{article.status==="published"?"Published":"Draft"}</Badge><Link href={`/admin/articles/${article.id}`} className="text-xs font-semibold text-foreground hover:underline">Edit</Link><form action={deleteArticle}><input type="hidden" name="articleId" value={article.id}/><button className="text-xs font-medium text-destructive hover:underline" type="submit">Hapus</button></form></div>
   </div>)}</div>:<div className="px-6 py-16 text-center"><FileText size={24} className="mx-auto text-muted-foreground"/><h2 className="mt-3 text-sm font-semibold">Belum ada artikel</h2><p className="mt-1 text-xs text-muted-foreground">Mulai buat cerita pertama untuk Costa Journal.</p><Link href="/admin/articles/new" className={buttonVariants({className:"mt-5"})}><Plus size={15}/> Tulis artikel pertama</Link></div>}
  </Card>
 </div>;
}
