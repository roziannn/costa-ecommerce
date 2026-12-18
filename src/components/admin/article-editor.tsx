"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useEditor, EditorContent } from "@tiptap/react";
import { Mark } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import LinkExtension from "@tiptap/extension-link";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import ImageExtension from "@tiptap/extension-image";

import {
  ArrowLeft, Eye, Save, Link2, Bold, Italic, Underline as UnderlineIcon,
  List, ListOrdered, Heading1, Heading2, Heading3, Quote, Undo2, Redo2, Unlink,
  AlignLeft, AlignCenter, AlignRight, AlignJustify, ImagePlus, Loader2,
} from "lucide-react";
import { saveArticle } from "@/app/admin/articles/actions";
import { Card } from "@/components/ui/card";
import AdminFlashMessage from "@/components/admin/admin-flash-message";

const TextStyle = Mark.create({
  name: "textStyle",
  addAttributes() {
    return {
      fontFamily: {
        default: null,
        parseHTML: element => element.style.fontFamily?.replace(/["']/g, "") || null,
        renderHTML: attributes => attributes.fontFamily ? { style: `font-family: ${attributes.fontFamily}` } : {},
      },
      fontSize: {
        default: null,
        parseHTML: element => element.style.fontSize || null,
        renderHTML: attributes => attributes.fontSize ? { style: `font-size: ${attributes.fontSize}` } : {},
      },
    };
  },
  parseHTML() { return [{ tag: "span[style]" }]; },
  renderHTML({ HTMLAttributes }) { return ["span", HTMLAttributes, 0]; },
});

function createSlug(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[\\u0300-\\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 240);
}

export default function ArticleEditor({ article, categories = [], error = "" }: {
  categories?: string[];
  article?: { id: string; title: string; slug: string; category: string; excerpt: string | null; content: string; coverImage: string | null; readTime: string; status: string };
  error?: string;
}) {
  const [title, setTitle] = useState(article?.title ?? "");
  const [slug, setSlug] = useState(article?.slug ?? "");
  const [content, setContent] = useState(article?.content ?? "");
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [showImageInput, setShowImageInput] = useState(false);
  const [imageAlt, setImageAlt] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUploading, setImageUploading] = useState(false);
  const [imageProgress, setImageProgress] = useState(0);
  const [coverImage, setCoverImage] = useState(article?.coverImage ?? "");
  const [coverUploading, setCoverUploading] = useState(false);
  const imageSelection = useRef<number | null>(null);
  const coverFileInput = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ link: false, underline: false }),
      Underline,
      TextStyle,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      ImageExtension.configure({ inline: false, allowBase64: false }),
      LinkExtension.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: { class: "text-blue-600 underline underline-offset-2", rel: "noopener noreferrer", target: "_blank" },
      }),
    ],
    content: article?.content ?? "",
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: "article-tiptap-editor min-h-[420px] px-5 py-4 text-sm leading-8 text-foreground outline-none",
        "aria-label": "Isi artikel",
      },
    },
    onUpdate: ({ editor: currentEditor }) => setContent(currentEditor.getHTML()),
  });

  useEffect(() => {
    if (editor && article?.content !== undefined && editor.getHTML() !== article.content) {
      editor.commands.setContent(article.content || "");
      setContent(article.content || "");
    }
  }, [editor, article?.content]);

  function handleTitleChange(value: string) {
    setTitle(value);
    setSlug(createSlug(value));
  }

  function openLinkInput() {
    if (!editor) return;
    setLinkUrl((editor.getAttributes("link").href as string | undefined) ?? "");
    setShowLinkInput(value => !value);
  }

  function applyLink() {
    if (!editor) return;
    const value = linkUrl.trim();
    if (!value) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      setShowLinkInput(false);
      return;
    }
    const href = /^(https?:|mailto:|tel:)/i.test(value) ? value : `https://${value}`;
    editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
    setShowLinkInput(false);
  }

  function openImageInput() {
    if (!editor) return;
    imageSelection.current = editor.state.selection.from;
    setImageFile(null);
    setImageAlt("");
    setShowImageInput(value => !value);
    setShowLinkInput(false);
  }

  async function insertImage() {
    if (!editor || !imageFile || imageUploading) return;
    const file = imageFile;
    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/avif"];
    if (!allowedTypes.includes(file.type) || file.size > 5 * 1024 * 1024) {
      window.alert("Pilih gambar JPG, PNG, WebP, atau AVIF maksimal 5 MB.");
      return;
    }
    setImageUploading(true);
    setImageProgress(0);
    try {
      const signedResponse = await fetch("/api/admin/articles/images/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contentType: file.type, size: file.size }),
      });
      const signed = await signedResponse.json();
      if (!signedResponse.ok) throw new Error(signed.message || "Gagal menyiapkan upload gambar.");
      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("PUT", signed.uploadUrl);
        xhr.setRequestHeader("Content-Type", file.type);
        xhr.upload.addEventListener("progress", event => {
          if (event.lengthComputable) setImageProgress(Math.round((event.loaded / event.total) * 100));
        });
        xhr.addEventListener("load", () => xhr.status >= 200 && xhr.status < 300
          ? resolve()
          : reject(new Error(`Upload gambar gagal (HTTP ${xhr.status}). Periksa CORS dan izin bucket Tigris.`)));
        xhr.addEventListener("error", () => reject(new Error("Upload gagal. Periksa koneksi dan konfigurasi CORS Tigris.")));
        xhr.send(file);
      });
      const position = imageSelection.current;
      const chain = editor.chain().focus();
      if (position !== null) chain.setTextSelection(Math.min(position, editor.state.doc.content.size));
      chain.setImage({ src: signed.publicUrl, alt: imageAlt.trim() || file.name.replace(/\\.[^.]+$/, "") || "Gambar artikel" }).run();
      setShowImageInput(false);
      setImageFile(null);
      setImageAlt("");
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "Gagal mengunggah gambar.");
    } finally {
      setImageUploading(false);
      setImageProgress(0);
    }
  }

  function removeLink() {
    editor?.chain().focus().extendMarkRange("link").unsetLink().run();
    setLinkUrl("");
    setShowLinkInput(false);
  }

  const buttonClass = "flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition hover:bg-background hover:text-foreground disabled:opacity-35";
  return <div className="space-y-5">
    <div className="flex items-center gap-3">
      <Link href="/admin/articles" className="flex h-9 w-9 items-center justify-center rounded-lg border border-border hover:bg-muted"><ArrowLeft size={16}/></Link>
      <div><h1 className="text-xl font-semibold">{article ? "Edit artikel" : "Tulis artikel"}</h1><p className="mt-1 text-xs text-muted-foreground">Buat bacaan editorial untuk The Costa Journal.</p></div>
    </div>
    {error && <AdminFlashMessage variant="error" message={error === "duplicate" ? "URL artikel sudah digunakan." : "Periksa kembali data artikel."}/>}
    <form action={saveArticle} className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
      {article && <input type="hidden" name="articleId" value={article.id}/>}
      <div className="space-y-5">
        <Card className="space-y-4 p-5">
          <div><label htmlFor="article-title" className="mb-1.5 block text-xs font-semibold">Judul artikel</label><input id="article-title" name="title" required minLength={3} maxLength={220} value={title} onChange={event => handleTitleChange(event.target.value)} placeholder="Contoh: Menciptakan ruang yang terasa seperti rumah" className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"/></div>
          <div><label htmlFor="article-slug" className="mb-1.5 block text-xs font-semibold">URL / Slug otomatis</label><input id="article-slug" name="slug" required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={slug} readOnly className="h-10 w-full rounded-lg border border-input bg-muted px-3 text-xs text-muted-foreground outline-none"/><p className="mt-1 flex items-center gap-1.5 text-[10px] text-muted-foreground"><Link2 size={11}/> Dibuat otomatis dari judul: /articles/{slug || "judul-artikel"}</p></div>
          <div><label className="mb-1.5 block text-xs font-semibold">Ringkasan artikel</label><textarea name="excerpt" rows={3} maxLength={500} defaultValue={article?.excerpt ?? ""} placeholder="Deskripsi singkat yang tampil di daftar artikel..." className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-xs leading-6 outline-none focus:ring-2 focus:ring-ring"/></div>
          <div>
            <div className="mb-1.5"><label className="block text-xs font-semibold">Isi artikel</label></div>
            <input type="hidden" name="content" value={content}/>
            <div className="overflow-hidden rounded-xl border border-input bg-background focus-within:ring-2 focus-within:ring-ring">
              <div className="flex flex-wrap items-center gap-1 border-b border-border bg-muted/40 p-2">
                <button type="button" onMouseDown={event => event.preventDefault()} title="Bold" aria-label="Bold" disabled={!editor} onClick={() => editor?.chain().focus().toggleBold().run()} className={buttonClass}><Bold size={15}/></button>
                <button type="button" onMouseDown={event => event.preventDefault()} title="Italic" aria-label="Italic" disabled={!editor} onClick={() => editor?.chain().focus().toggleItalic().run()} className={buttonClass}><Italic size={15}/></button>
                <button type="button" onMouseDown={event => event.preventDefault()} title="Underline" aria-label="Underline" disabled={!editor} onClick={() => editor?.chain().focus().toggleUnderline().run()} className={buttonClass}><UnderlineIcon size={15}/></button>
                <span className="mx-1 h-5 border-l border-border"/>
                <button type="button" title="Heading 1" aria-label="Heading 1" disabled={!editor} onMouseDown={event => event.preventDefault()} onClick={() => editor?.chain().focus().setHeading({ level: 1 }).run()} className={`${buttonClass} ${editor?.isActive("heading",{level:1}) ? "bg-background text-foreground shadow-sm" : ""}`}><Heading1 size={15}/></button>
                <button type="button" title="Heading 2" aria-label="Heading 2" disabled={!editor} onMouseDown={event => event.preventDefault()} onClick={() => editor?.chain().focus().setHeading({ level: 2 }).run()} className={`${buttonClass} ${editor?.isActive("heading",{level:2}) ? "bg-background text-foreground shadow-sm" : ""}`}><Heading2 size={15}/></button>
                <button type="button" title="Heading 3" aria-label="Heading 3" disabled={!editor} onMouseDown={event => event.preventDefault()} onClick={() => editor?.chain().focus().setHeading({ level: 3 }).run()} className={`${buttonClass} ${editor?.isActive("heading",{level:3}) ? "bg-background text-foreground shadow-sm" : ""}`}><Heading3 size={15}/></button>
                <span className="mx-1 h-5 border-l border-border"/>
                <select aria-label="Jenis font" title="Jenis font" defaultValue="" onChange={event => { const value = event.target.value; if (value) editor?.chain().focus().setMark("textStyle", { fontFamily: value }).run(); }} className="h-8 max-w-[130px] rounded-md border border-input bg-background px-2 text-xs text-foreground">
                  <option value="">Font</option>
                  <option value="Arial, sans-serif">Arial</option>
                  <option value="Georgia, serif">Georgia</option>
                  <option value="'Times New Roman', serif">Times New Roman</option>
                  <option value="Verdana, sans-serif">Verdana</option>
                  <option value="Tahoma, sans-serif">Tahoma</option>
                  <option value="monospace">Monospace</option>
                </select>
                <select aria-label="Ukuran font" title="Ukuran font" defaultValue="" onChange={event => { const value = event.target.value; if (value) editor?.chain().focus().setMark("textStyle", { fontSize: value }).run(); }} className="h-8 w-[92px] rounded-md border border-input bg-background px-2 text-xs text-foreground">
                  <option value="">Ukuran</option>
                  <option value="10px">10</option><option value="12px">12</option><option value="14px">14</option><option value="16px">16</option><option value="18px">18</option><option value="20px">20</option><option value="24px">24</option><option value="28px">28</option><option value="32px">32</option><option value="36px">36</option><option value="48px">48</option>
                </select>
                <span className="mx-1 h-5 border-l border-border"/>
                <button type="button" onMouseDown={event => event.preventDefault()} title="Rata kiri" aria-label="Rata kiri" disabled={!editor} onClick={() => editor?.chain().focus().setTextAlign("left").run()} className={`${buttonClass} ${editor?.isActive({ textAlign: "left" }) ? "bg-background text-foreground shadow-sm" : ""}`}><AlignLeft size={15}/></button>
                <button type="button" onMouseDown={event => event.preventDefault()} title="Rata tengah" aria-label="Rata tengah" disabled={!editor} onClick={() => editor?.chain().focus().setTextAlign("center").run()} className={`${buttonClass} ${editor?.isActive({ textAlign: "center" }) ? "bg-background text-foreground shadow-sm" : ""}`}><AlignCenter size={15}/></button>
                <button type="button" onMouseDown={event => event.preventDefault()} title="Rata kanan" aria-label="Rata kanan" disabled={!editor} onClick={() => editor?.chain().focus().setTextAlign("right").run()} className={`${buttonClass} ${editor?.isActive({ textAlign: "right" }) ? "bg-background text-foreground shadow-sm" : ""}`}><AlignRight size={15}/></button>
                <button type="button" onMouseDown={event => event.preventDefault()} title="Rata kiri-kanan" aria-label="Rata kiri-kanan" disabled={!editor} onClick={() => editor?.chain().focus().setTextAlign("justify").run()} className={`${buttonClass} ${editor?.isActive({ textAlign: "justify" }) ? "bg-background text-foreground shadow-sm" : ""}`}><AlignJustify size={15}/></button>
                <span className="mx-1 h-5 border-l border-border"/>
                <button type="button" onMouseDown={event => event.preventDefault()} title="Bullet list" aria-label="Bullet list" disabled={!editor} onClick={() => { if (!editor) return; editor.chain().focus().toggleBulletList().run(); }} className={`${buttonClass} ${editor?.isActive("bulletList") ? "bg-background text-foreground shadow-sm" : ""}`}><List size={15}/></button>
                <button type="button" onMouseDown={event => event.preventDefault()} title="Numbered list" aria-label="Numbered list" disabled={!editor} onClick={() => editor?.chain().focus().toggleOrderedList().run()} className={buttonClass}><ListOrdered size={15}/></button>
                <button type="button" onMouseDown={event => event.preventDefault()} title="Quote" aria-label="Quote" disabled={!editor} onClick={() => editor?.chain().focus().toggleBlockquote().run()} className={buttonClass}><Quote size={15}/></button>
                <button type="button" onMouseDown={event => event.preventDefault()} title="Insert link" aria-label="Insert link" disabled={!editor} onClick={openLinkInput} className={buttonClass}><Link2 size={15}/></button>
                <button type="button" onMouseDown={event => event.preventDefault()} title="Remove link" aria-label="Remove link" disabled={!editor} onClick={() => editor?.chain().focus().unsetLink().run()} className={buttonClass}><Unlink size={15}/></button>
                <button type="button" onMouseDown={event => event.preventDefault()} title="Sisipkan gambar" aria-label="Sisipkan gambar" disabled={!editor} onClick={openImageInput} className={`${buttonClass} ${showImageInput ? "bg-background text-foreground shadow-sm" : ""}`}><ImagePlus size={15}/></button>
                <span className="mx-1 h-5 border-l border-border"/>
                <button type="button" onMouseDown={event => event.preventDefault()} title="Undo" aria-label="Undo" disabled={!editor?.can().undo()} onClick={() => editor?.chain().focus().undo().run()} className={buttonClass}><Undo2 size={15}/></button>
                <button type="button" onMouseDown={event => event.preventDefault()} title="Redo" aria-label="Redo" disabled={!editor?.can().redo()} onClick={() => editor?.chain().focus().redo().run()} className={buttonClass}><Redo2 size={15}/></button>
              </div>
              {showLinkInput && (
                <div className="flex flex-wrap items-center gap-2 border-b border-border bg-background px-3 py-3">
                  <label htmlFor="article-link-url" className="shrink-0 text-xs font-medium text-muted-foreground">URL tautan</label>
                  <input
                    id="article-link-url"
                    type="url"
                    value={linkUrl}
                    onChange={event => setLinkUrl(event.target.value)}
                    onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); applyLink(); } if (event.key === "Escape") setShowLinkInput(false); }}
                    placeholder="https://contoh.com"
                    className="h-9 min-w-[180px] flex-1 rounded-md border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-ring"
                    autoFocus
                  />
                  <button type="button" onClick={applyLink} className="h-9 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground hover:opacity-90">Terapkan</button>
                  <button type="button" onClick={removeLink} className="h-9 rounded-md border border-border px-3 text-xs hover:bg-muted">Hapus tautan</button>
                  <button type="button" onClick={() => setShowLinkInput(false)} className="h-9 rounded-md px-2 text-xs text-muted-foreground hover:bg-muted">Batal</button>
                </div>
              )}
              {showImageInput && (
                <div className="space-y-3 border-b border-border bg-background px-3 py-3">
                  <div className="flex flex-wrap items-end gap-2">
                    <div className="min-w-[220px] flex-1 space-y-1">
                      <label htmlFor="article-image-file" className="block text-xs font-medium text-muted-foreground">Pilih gambar dari perangkat</label>
                      <input id="article-image-file" type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={imageUploading} onChange={event => setImageFile(event.target.files?.[0] ?? null)} className="block h-9 w-full text-xs file:mr-3 file:h-8 file:rounded-md file:border-0 file:bg-muted file:px-3 file:text-xs file:font-medium"/>
                    </div>
                    <div className="min-w-[150px] flex-1 space-y-1">
                      <label htmlFor="article-image-alt" className="block text-xs font-medium text-muted-foreground">Alt text (opsional)</label>
                      <input id="article-image-alt" type="text" value={imageAlt} onChange={event => setImageAlt(event.target.value)} placeholder="Deskripsi gambar" className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-ring"/>
                    </div>
                    <button type="button" onClick={insertImage} disabled={!imageFile || imageUploading} className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50">
                      {imageUploading ? <Loader2 size={14} className="animate-spin"/> : <ImagePlus size={14}/>}
                      {imageUploading ? "Mengunggah..." : "Upload & sisipkan"}
                    </button>
                    <button type="button" disabled={imageUploading} onClick={() => setShowImageInput(false)} className="h-9 rounded-md px-2 text-xs text-muted-foreground hover:bg-muted disabled:opacity-50">Batal</button>
                  </div>
                  {imageUploading && <div className="space-y-1"><div className="flex justify-between text-[11px] text-muted-foreground"><span>Mengunggah gambar ke Tigris...</span><span>{imageProgress}%</span></div><div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary transition-all" style={{ width: `${imageProgress}%` }}/></div></div>}
                  <p className="text-[10px] text-muted-foreground">JPG, PNG, WebP, atau AVIF · Maksimal 5 MB.</p>
                </div>
              )}
              <EditorContent editor={editor}/>
              <div className="border-t border-border px-4 py-2 text-[10px] text-muted-foreground">Format teks, heading, daftar, kutipan, dan tautan. Perubahan tersimpan saat artikel disimpan.</div>
            </div>
          </div>
        </Card>
        <Card className="space-y-4 p-5">
          <h2 className="text-sm font-semibold">Tampilan artikel</h2>
          <div className="space-y-2">
            <label htmlFor="article-cover-file" className="block text-xs font-semibold">Gambar cover artikel</label>
            <input type="hidden" name="coverImage" value={coverImage}/>
            {coverImage && <div className="relative overflow-hidden rounded-lg border border-border bg-muted">
              <img src={coverImage} alt="Preview cover artikel" className="aspect-[16/9] w-full object-cover"/>
              <button type="button" disabled={coverUploading} onClick={() => { setCoverImage(""); if (coverFileInput.current) coverFileInput.current.value = ""; }} className="absolute right-2 top-2 rounded-md bg-black/70 px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-black/85 disabled:opacity-50">Hapus cover</button>
            </div>}
            <input ref={coverFileInput} id="article-cover-file" type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={coverUploading} onChange={async event => {
              const file = event.target.files?.[0];
              if (!file) return;
              if (!["image/jpeg","image/png","image/webp","image/avif"].includes(file.type) || file.size > 5 * 1024 * 1024) {
                window.alert("Pilih gambar JPG, PNG, WebP, atau AVIF maksimal 5 MB.");
                event.target.value = "";
                return;
              }
              setCoverUploading(true);
              try {
                const response = await fetch("/api/admin/articles/images/upload", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contentType: file.type, size: file.size }) });
                const signed = await response.json();
                if (!response.ok) throw new Error(signed.message || "Gagal menyiapkan upload cover.");
                await new Promise<void>((resolve, reject) => {
                  const xhr = new XMLHttpRequest();
                  xhr.open("PUT", signed.uploadUrl);
                  xhr.setRequestHeader("Content-Type", file.type);
                  xhr.addEventListener("load", () => xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error("Upload cover gagal. Periksa CORS Tigris.")));
                  xhr.addEventListener("error", () => reject(new Error("Upload gagal. Periksa koneksi dan CORS Tigris.")));
                  xhr.send(file);
                });
                setCoverImage(signed.publicUrl);
              } catch (error) {
                window.alert(error instanceof Error ? error.message : "Gagal mengunggah cover.");
                event.target.value = "";
              } finally {
                setCoverUploading(false);
              }
            }} className="block w-full text-xs file:mr-3 file:h-9 file:rounded-md file:border-0 file:bg-muted file:px-3 file:text-xs file:font-medium"/>
            {coverUploading && <p className="text-[11px] text-muted-foreground">Mengunggah cover ke Tigris...</p>}
            <p className="text-[10px] text-muted-foreground">JPG, PNG, WebP, atau AVIF · Maksimal 5 MB. Rasio 16:9 disarankan.</p>
          </div>
          <div><label htmlFor="article-category" className="mb-1.5 block text-xs font-semibold">Kategori</label><select id="article-category" name="category" required defaultValue={article?.category ?? categories[0] ?? ""} className="h-10 w-full rounded-lg border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-ring"><option value="" disabled>Pilih kategori</option>{categories.map(category => <option key={category} value={category}>{category}</option>)}</select>{categories.length === 0 && <p className="mt-1 text-[10px] text-muted-foreground">Tambahkan kategori terlebih dahulu di pengelolaan kategori artikel.</p>}</div>
          <div><label htmlFor="article-read-time" className="mb-1.5 block text-xs font-semibold">Estimasi baca</label><select id="article-read-time" name="readTime" required defaultValue={article?.readTime ?? "4 menit membaca"} className="h-10 w-full rounded-lg border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-ring">{[1,2,4,6,8,10,12,14,16,18,20].map(minutes => <option key={minutes} value={`${minutes} menit membaca`}>{minutes} menit membaca</option>)}</select></div>
        </Card>
      </div>
      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start"><Card className="space-y-4 p-5"><h2 className="text-sm font-semibold">Publish</h2><div><label className="mb-1.5 block text-xs font-semibold">Status artikel</label><select name="status" defaultValue={article?.status ?? "draft"} className="h-10 w-full rounded-lg border border-input bg-background px-3 text-xs"><option value="draft">Draft</option><option value="published">Published</option></select></div><button type="submit" className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:opacity-90"><Save size={14}/> Simpan artikel</button><Link href="/articles" target="_blank" className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-border text-xs font-medium hover:bg-muted"><Eye size={14}/> Preview journal</Link></Card></aside>
    </form>
    <style jsx global>{`
      .article-tiptap-editor.tiptap { min-height: 420px; outline: none; }
      .article-tiptap-editor.tiptap p { margin: .5rem 0; }
      .article-tiptap-editor.tiptap h1 { font-size: 2rem; font-weight: 700; line-height: 1.25; margin: 1.5rem 0 .75rem; }
      .article-tiptap-editor.tiptap h2 { display: block; font-size: 1.5rem; font-weight: 600; line-height: 1.35; margin: 1.25rem 0 .5rem; }
      .article-tiptap-editor.tiptap h3 { display: block; font-size: 1.2rem; font-weight: 600; line-height: 1.4; margin: 1rem 0 .5rem; }
      .article-tiptap-editor.tiptap ul, .article-tiptap-editor.tiptap ul[data-type="bulletList"] { display: block; list-style: disc !important; list-style-type: disc !important; padding-left: 1.75rem; margin: .75rem 0; }
      .article-tiptap-editor.tiptap li { display: list-item; }
      .article-tiptap-editor.tiptap li p { margin: .15rem 0; }
      .article-tiptap-editor.tiptap ol { list-style: decimal; padding-left: 1.5rem; margin: .75rem 0; }
      .article-tiptap-editor.tiptap blockquote { border-left: 3px solid #a1a1aa; padding-left: 1rem; color: #71717a; margin: 1rem 0; }
      .article-tiptap-editor.tiptap a { color: #2563eb; text-decoration: underline; }
      .article-tiptap-editor.tiptap img { display: block; max-width: 100%; height: auto; margin: 1rem auto; border-radius: .5rem; }
      .article-tiptap-editor.tiptap img.ProseMirror-selectednode { outline: 2px solid var(--ring); }
    `}</style>
  </div>;
}
