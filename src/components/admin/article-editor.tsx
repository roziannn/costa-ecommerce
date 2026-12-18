"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Eye, Save, Link2, Bold, Italic, Underline, List, ListOrdered, Heading2, Heading3, Quote, Undo2, Redo2, Minus, AlignLeft, Code } from "lucide-react";
import { saveArticle } from "@/app/admin/articles/actions";
import { Card } from "@/components/ui/card";
import AdminFlashMessage from "@/components/admin/admin-flash-message";

function createSlug(value: string) {
 return value.toLowerCase().normalize("NFKD").replace(/[\\u0300-\\u036f]/g,"")
  .replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,240);
}

type Tool = { label: string; icon: typeof Bold; command?: string; value?: string; action?: "link" };
const tools: Tool[] = [
 {label:"Bold",icon:Bold,command:"bold"},{label:"Italic",icon:Italic,command:"italic"},{label:"Underline",icon:Underline,command:"underline"},
 {label:"Heading 2",icon:Heading2,command:"formatBlock",value:"h2"},{label:"Heading 3",icon:Heading3,command:"formatBlock",value:"h3"},
 {label:"Bullet list",icon:List,command:"insertUnorderedList"},{label:"Numbered list",icon:ListOrdered,command:"insertOrderedList"},
 {label:"Quote",icon:Quote,command:"formatBlock",value:"blockquote"},{label:"Insert link",icon:Link2,action:"link"},
 {label:"Undo",icon:Undo2,command:"undo"},{label:"Redo",icon:Redo2,command:"redo"},
];

export default function ArticleEditor({article,error=""}:{article?:{id:string;title:string;slug:string;category:string;excerpt:string|null;content:string;coverImage:string|null;readTime:string;status:string};error?:string}) {
 const [title,setTitle]=useState(article?.title??"");
 const [slug,setSlug]=useState(article?.slug??"");
 const [content,setContent]=useState(article?.content??"");
 const editorRef=useRef<HTMLDivElement>(null);
 function handleTitleChange(value:string) { setTitle(value); setSlug(createSlug(value)); }
 function runTool(tool:Tool) {
  editorRef.current?.focus();
  if(tool.action==="link") {
   const url=window.prompt("Masukkan URL tautan:");
   if(url) document.execCommand("createLink",false,url);
  } else if(tool.command) document.execCommand(tool.command,false,tool.value);
  if(editorRef.current) setContent(editorRef.current.innerHTML);
 }
 function handleEditorInput() { if(editorRef.current) setContent(editorRef.current.innerHTML); }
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
     <div>
      <div className="mb-1.5 flex items-center justify-between"><label className="block text-xs font-semibold">Isi artikel</label><span className="text-[10px] text-muted-foreground">Rich text editor</span></div>
      <input type="hidden" name="content" value={content}/>
      <div className="overflow-hidden rounded-xl border border-input bg-background focus-within:ring-2 focus-within:ring-ring">
       <div className="flex flex-wrap items-center gap-1 border-b border-border bg-muted/40 p-2">
        {tools.map((tool,index)=><button key={tool.label} type="button" title={tool.label} aria-label={tool.label} onMouseDown={event=>event.preventDefault()} onClick={()=>runTool(tool)} className={`flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition hover:bg-background hover:text-foreground ${index===3||index===5||index===7||index===9?"ml-1 border-l border-border pl-2":""}`}><tool.icon size={15}/></button>)}
       </div>
       <div ref={editorRef} contentEditable suppressContentEditableWarning role="textbox" aria-label="Isi artikel" aria-multiline="true" onInput={handleEditorInput} onBlur={handleEditorInput} dangerouslySetInnerHTML={{__html:content}} data-placeholder="Mulai menulis cerita Costa di sini..." className="article-rich-editor min-h-[420px] px-5 py-4 text-sm leading-8 text-foreground outline-none"/>
       <div className="border-t border-border px-4 py-2 text-[10px] text-muted-foreground">Pilih teks untuk memformat. Gunakan heading, bold, italic, daftar, kutipan, dan tautan.</div>
      </div>
     </div>
    </Card>
    <Card className="space-y-4 p-5"><h2 className="text-sm font-semibold">Tampilan artikel</h2><div><label className="mb-1.5 block text-xs font-semibold">URL gambar cover</label><input type="url" name="coverImage" defaultValue={article?.coverImage??""} placeholder="https://..." className="h-10 w-full rounded-lg border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-ring"/></div><div><label className="mb-1.5 block text-xs font-semibold">Kategori</label><input name="category" required maxLength={100} defaultValue={article?.category??"Inspiration"} placeholder="Living, Workspace, Care Guide..." className="h-10 w-full rounded-lg border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-ring"/></div><div><label className="mb-1.5 block text-xs font-semibold">Estimasi baca</label><input name="readTime" required maxLength={40} defaultValue={article?.readTime??"4 menit membaca"} className="h-10 w-full rounded-lg border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-ring"/></div></Card>
   </div>
   <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start"><Card className="space-y-4 p-5"><h2 className="text-sm font-semibold">Publish</h2><div><label className="mb-1.5 block text-xs font-semibold">Status artikel</label><select name="status" defaultValue={article?.status??"draft"} className="h-10 w-full rounded-lg border border-input bg-background px-3 text-xs"><option value="draft">Draft</option><option value="published">Published</option></select></div><button type="submit" className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:opacity-90"><Save size={14}/> Simpan artikel</button><Link href="/articles" target="_blank" className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-border text-xs font-medium hover:bg-muted"><Eye size={14}/> Preview journal</Link></Card></aside>
  </form>
  <style jsx global>{`
   .article-rich-editor:empty:before { content: attr(data-placeholder); color: #9ca3af; pointer-events: none; }
   .article-rich-editor h2 { font-size: 1.5rem; font-weight: 600; line-height: 1.35; margin: 1.25rem 0 .5rem; }
   .article-rich-editor h3 { font-size: 1.2rem; font-weight: 600; line-height: 1.4; margin: 1rem 0 .5rem; }
   .article-rich-editor p { margin: .5rem 0; }
   .article-rich-editor ul { list-style: disc; padding-left: 1.5rem; margin: .75rem 0; }
   .article-rich-editor ol { list-style: decimal; padding-left: 1.5rem; margin: .75rem 0; }
   .article-rich-editor blockquote { border-left: 3px solid #a1a1aa; padding-left: 1rem; color: #71717a; margin: 1rem 0; }
   .article-rich-editor a { color: #2563eb; text-decoration: underline; }
  `}</style>
 </div>;
}
