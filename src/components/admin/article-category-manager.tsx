"use client";

import { useState, useTransition } from "react";
import { FolderPlus, Pencil, Plus, Trash2, X, Check, LoaderCircle, Tags } from "lucide-react";
import { saveArticleCategory, deleteArticleCategory } from "@/app/admin/articles/actions";

type Category = { id: string; name: string; slug: string; description: string | null };

export default function ArticleCategoryManager({ categories }: { categories: Category[] }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function resetForm() {
    setEditing(null); setName(""); setDescription(""); setMessage(""); setError("");
  }
  function edit(category: Category) {
    setEditing(category); setName(category.name); setDescription(category.description ?? ""); setMessage(""); setError("");
  }
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage(""); setError("");
    startTransition(async () => {
      const result = await saveArticleCategory({ id: editing?.id, name, description });
      if (result.ok) { setMessage(result.message); resetForm(); }
      else setError(result.message);
    });
  }
  function remove(category: Category) {
    if (!window.confirm(`Hapus kategori "${category.name}"?`)) return;
    setMessage(""); setError("");
    startTransition(async () => {
      const result = await deleteArticleCategory(category.id);
      if (result.ok) setMessage(result.message); else setError(result.message);
    });
  }

  return <>
    <button type="button" onClick={() => { resetForm(); setOpen(true); }} className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-background px-4 text-xs font-semibold text-foreground shadow-sm transition hover:bg-muted"><Tags size={15}/> Kategori artikel</button>
    {open && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[2px]" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="article-category-title" className="max-h-[min(680px,90dvh)] w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
        <header className="flex items-start justify-between border-b border-border px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-muted"><Tags size={17}/></span><div><h2 id="article-category-title" className="text-sm font-semibold">Kategori artikel</h2><p className="mt-0.5 text-[11px] text-muted-foreground">Kelola topik untuk mengelompokkan Costa Journal.</p></div></div>
          <button type="button" aria-label="Tutup" onClick={() => setOpen(false)} className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted"><X size={17}/></button>
        </header>
        <div className="grid gap-5 overflow-y-auto p-5 sm:grid-cols-[1fr_1.1fr] sm:p-6">
          <form onSubmit={submit} className="space-y-3">
            <h3 className="text-xs font-semibold">{editing ? "Edit kategori" : "Tambah kategori"}</h3>
            <div><label htmlFor="article-category-name" className="mb-1.5 block text-[11px] font-medium text-muted-foreground">Nama kategori</label><input id="article-category-name" value={name} onChange={(event) => setName(event.target.value)} required minLength={2} maxLength={100} placeholder="Contoh: Living" className="h-10 w-full rounded-lg border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-ring"/></div>
            <div><label htmlFor="article-category-description" className="mb-1.5 block text-[11px] font-medium text-muted-foreground">Deskripsi (opsional)</label><textarea id="article-category-description" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={300} rows={3} placeholder="Tentang kategori ini..." className="w-full resize-none rounded-lg border border-input bg-background px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-ring"/></div>
            {error && <p role="alert" className="text-[11px] text-destructive">{error}</p>}
            {message && <p role="status" className="text-[11px] text-emerald-600">{message}</p>}
            <div className="flex gap-2"><button disabled={pending} type="submit" className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground disabled:opacity-50">{pending ? <LoaderCircle size={14} className="animate-spin"/> : editing ? <Check size={14}/> : <Plus size={14}/>} {editing ? "Simpan perubahan" : "Tambah kategori"}</button>{editing && <button type="button" onClick={resetForm} className="h-9 rounded-lg border border-border px-3 text-xs font-medium">Batal</button>}</div>
          </form>
          <div className="min-w-0">
            <div className="mb-2 flex items-center justify-between"><h3 className="text-xs font-semibold">Daftar kategori</h3><span className="rounded-full bg-muted px-2 py-1 text-[10px] text-muted-foreground">{categories.length}</span></div>
            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {categories.length ? categories.map((category) => <div key={category.id} className={`flex items-center gap-2 rounded-xl border p-3 ${editing?.id === category.id ? "border-primary/40 bg-muted/60" : "border-border"}`}>
                <div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">{category.name}</p><p className="mt-0.5 truncate text-[10px] text-muted-foreground">/{category.slug}</p>{category.description && <p className="mt-1 line-clamp-2 text-[10px] text-muted-foreground">{category.description}</p>}</div>
                <button type="button" title="Edit kategori" onClick={() => edit(category)} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"><Pencil size={14}/></button>
                <button type="button" title="Hapus kategori" disabled={pending} onClick={() => remove(category)} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-40"><Trash2 size={14}/></button>
              </div>) : <div className="rounded-xl border border-dashed border-border px-3 py-8 text-center"><FolderPlus size={21} className="mx-auto text-muted-foreground"/><p className="mt-2 text-[11px] text-muted-foreground">Belum ada kategori artikel.</p></div>}
            </div>
          </div>
        </div>
        <footer className="flex justify-end border-t border-border bg-muted/30 px-5 py-3 sm:px-6"><button type="button" onClick={() => setOpen(false)} className="h-9 rounded-lg border border-border bg-background px-4 text-xs font-semibold hover:bg-muted">Selesai</button></footer>
      </section>
    </div>}
  </>;
}
