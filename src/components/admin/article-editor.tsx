"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Eye, Save, Link2 } from "lucide-react";
import { saveArticle } from "@/app/admin/articles/actions";
import { Card } from "@/components/ui/card";
import AdminFlashMessage from "@/components/admin/admin-flash-message";

function createSlug(value: string) {
 return value.toLowerCase().normalize("NFKD").replace(/[\\u0300-\\u036f]/g,"")
  .replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,240);
}

export default function ArticleEditor({article,error=""}:{article?:{id:string;title:string;slug:string;category:string;excerpt:string|null;content:string;coverImage:string|null;readTime:string;status:string};error?:string}) {
 const [title,setTitle]=useState(article?.title??"");
 const [slug,setSlug]=useState(article?.slug??"");
 function handleTitleChange(value:string) {
  setTitle(value);
  setSlug(createSlug(value));
 }
 return <div className="space-y-5">
  <div className="flex items-center gap-3"><Link href="/admin/articles" className="flex h-9 w-9 items-center justify-center rounded-lg border border-border hover:bg-muted"><ArrowLeft size={16}/></Link><div><h1 className="text-xl font-semibold">{article?"Edit artikel":"Tulis artikel"}</h1><p className="mt-1 text-xs text-muted-foreground">Buat bacaan editorial untuk The Costa Journal.</p></div></div>
  {error&&<AdminFlashMessage variant="error" message={error==="duplicate"?"URL artikel sudah digunakan.":"Periksa kembali data artikel."}/>}
  <form action={saveArticle} className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
   {article&&<input type="hidden" name="articleId" value={article.id}/>}
   <div className="space-y-5">
    <Card className="space-y-4 p-5">
     <div><label htmlFor="article-title" className="mb-1.5 block text-xs font-semibold">Judul artikel</label><input id="article-title" name="title" required minLength={3} maxLength={220} value={title} onChange={event=>handleTitleChange(event.target.value)} placeholder="Contoh: Menciptakan ruang yang terasa seperti rumah" className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"/></div>
     <div><label className="mb-1.5 block text-xs font-semibold" htmlFor="article-slug">URL / Slug otomatis</label><input id="article-slug" name="slug" required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={slug} readOnly className="h-10 w-full rounded-lg border border-input bg-muted px-3 text-xs text-muted-foreground outline-none"/><p className="mt-1 flex items-center gap-1.5 text-[10px] text-muted-foreground"><Link2 size={11}/> Dibuat otomatis dari judul artikel: /articles/{slug || "judul-artikel"}</p></div>
     <div><label className="mb-1.5 block text-xs font-semibold">Ringkasan artikel</label><textarea name="excerpt" rows={3} maxLength={500} defaultValue={article?.excerpt??""} placeholder="Deskripsi singkat yang tampil di daftar artikel..." className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-xs leading-6 outline-none focus:ring-2 focus:ring-ring"/></div>
     <div><label className="mb-1.5 block text-xs font-semibold">Isi artikel</label><textarea name="content" required minLength={30} maxLength={50000} rows={18} defaultValue={article?.content} placeholder="Tulis artikel di sini. Pisahkan paragraf dengan baris kosong..." className="w-full rounded-lg border border-input bg-background px-3 py-3 text-sm leading-7 outline-none focus:ring-2 focus:ring-ring"/><p className="mt-1 text-[10px] text-muted-foreground">Paragraf dipisahkan dengan baris kosong.</p></div>
    </Card>
    <Card className="space-y-4 p-5"><h2 className="text-sm font-semibold">Tampilan artikel</h2><div><label className="mb-1.5 block text-xs font-semibold">URL gambar cover</label><input type="url" name="coverImage" defaultValue={article?.coverImage??""} placeholder="https://..." className="h-10 w-full rounded-lg border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-ring"/></div><div><label className="mb-1.5 block text-xs font-semibold">Kategori</label><input name="category" required maxLength={100} defaultValue={article?.category??"Inspiration"} placeholder="Living, Workspace, Care Guide..." className="h-10 w-full rounded-lg border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-ring"/></div><div><label className="mb-1.5 block text-xs font-semibold">Estimasi baca</label><input name="readTime" required maxLength={40} defaultValue={article?.readTime??"4 menit membaca"} className="h-10 w-full rounded-lg border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-ring"/></div></Card>
   </div>
   <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start"><Card className="space-y-4 p-5"><h2 className="text-sm font-semibold">Publish</h2><div><label className="mb-1.5 block text-xs font-semibold">Status artikel</label><select name="status" defaultValue={article?.status??"draft"} className="h-10 w-full rounded-lg border border-input bg-background px-3 text-xs"><option value="draft">Draft</option><option value="published">Published</option></select></div><button type="submit" className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:opacity-90"><Save size={14}/> Simpan artikel</button><Link href="/articles" target="_blank" className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-border text-xs font-medium hover:bg-muted"><Eye size={14}/> Preview journal</Link></Card></aside>
  </form>
 </div>;
}
