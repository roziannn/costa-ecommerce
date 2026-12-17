"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowLeft, ArrowUp, Plus, Trash2 } from "lucide-react";
import { savePage } from "@/app/admin/pages/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card } from "@/components/ui/card";

type BlockType = "hero" | "rich_text" | "image_banner" | "product_grid" | "category_grid" | "faq";
type Block = { id: string; sectionType: BlockType; payload: Record<string, string>; isActive: boolean };

const blockOptions: { value: BlockType; label: string; description: string }[] = [
  { value: "hero", label: "Hero Banner", description: "Headline, description, image and CTA." },
  { value: "rich_text", label: "Rich Text", description: "Text content for an about or information section." },
  { value: "image_banner", label: "Image Banner", description: "Promotional image with optional heading and link." },
  { value: "product_grid", label: "Featured Products", description: "Display a selection of products." },
  { value: "category_grid", label: "Category Grid", description: "Display product categories." },
  { value: "faq", label: "FAQ", description: "Frequently asked questions." },
];

function makeBlock(sectionType: BlockType): Block {
  const defaults: Record<BlockType, Record<string, string>> = {
    hero: { title: "Your next favorite starts here", description: "Tell your brand story with a clear headline.", imageUrl: "", buttonLabel: "Shop now", buttonUrl: "/products" },
    rich_text: { title: "About our store", content: "Write your content here." },
    image_banner: { title: "A little something special", description: "", imageUrl: "", buttonLabel: "Discover more", buttonUrl: "/products" },
    product_grid: { title: "Featured products", description: "Explore our latest collection.", limit: "8" },
    category_grid: { title: "Shop by category", description: "", limit: "6" },
    faq: { title: "Frequently asked questions", content: "Question: How can I contact the store?\nAnswer: Send us a message through the contact page." },
  };
  return { id: crypto.randomUUID(), sectionType, payload: defaults[sectionType], isActive: true };
}

export default function PageEditor({ pageId = "", initialTitle = "", initialSlug = "", initialStatus = "draft", initialBlocks = [], error = "", saved = false }: {
  pageId?: string; initialTitle?: string; initialSlug?: string; initialStatus?: string; initialBlocks?: Block[]; error?: string; saved?: boolean;
}) {
  const [blocks, setBlocks] = useState<Block[]>(initialBlocks);
  const [blockType, setBlockType] = useState<BlockType>("hero");
  const [title, setTitle] = useState(initialTitle);
  const [slug, setSlug] = useState(initialSlug);
  const [status, setStatus] = useState(initialStatus);
  const updateBlock = (id: string, key: string, value: string) => setBlocks((current) => current.map((block) => block.id === id ? { ...block, payload: { ...block.payload, [key]: value } } : block));
  const moveBlock = (index: number, direction: -1 | 1) => setBlocks((current) => {
    const target = index + direction;
    if (target < 0 || target >= current.length) return current;
    const next = [...current];
    [next[index], next[target]] = [next[target], next[index]];
    return next;
  });

  return (
    <form action={savePage} className="space-y-5">
      <input type="hidden" name="pageId" value={pageId}/>
      <input type="hidden" name="sections" value={JSON.stringify(blocks)}/>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/admin/pages" className={buttonVariants({ variant: "outline", size: "icon" })} aria-label="Back to pages"><ArrowLeft size={16}/></Link>
          <div><h1 className="text-xl font-semibold tracking-tight text-foreground">{pageId ? "Edit page" : "Create page"}</h1><p className="mt-1 text-xs text-muted-foreground">Build your storefront page with configurable sections.</p></div>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/pages" className={buttonVariants({ variant: "outline" })}>Cancel</Link>
          <Button type="submit">Save page</Button>
        </div>
      </div>

      {saved && <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">Page berhasil disimpan.</p>}
      {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">{error === "duplicate" ? "URL path sudah digunakan." : "Periksa kembali judul, path, dan konten section."}</p>}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_280px]">
        <div className="space-y-4">
          <Card className="space-y-4 p-5">
            <div><h2 className="text-sm font-semibold text-foreground">Page information</h2><p className="mt-1 text-xs text-muted-foreground">Set the page name and its public URL.</p></div>
            <div><Label htmlFor="page-title">Page title</Label><Input id="page-title" name="title" required minLength={2} maxLength={180} value={title} onChange={(event) => { setTitle(event.target.value); if (!pageId && !slug) setSlug(event.target.value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")); }} className="mt-2"/></div>
            <div><Label htmlFor="page-slug">URL path</Label><div className="mt-2 flex items-center rounded-md border border-input bg-background focus-within:ring-2 focus-within:ring-ring"><span className="pl-3 text-sm text-muted-foreground">/</span><input id="page-slug" name="slug" required value={slug} onChange={(event) => setSlug(event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} className="h-10 min-w-0 flex-1 bg-transparent px-2 text-sm outline-none"/></div><p className="mt-1 text-[11px] text-muted-foreground">Gunakan huruf kecil, angka, dan tanda hubung. Contoh: about-us.</p></div>
          </Card>

          <div className="flex items-center justify-between gap-3"><div><h2 className="text-sm font-semibold text-foreground">Page sections</h2><p className="mt-1 text-xs text-muted-foreground">{blocks.length} section{blocks.length === 1 ? "" : "s"} · Atur urutan dan isi setiap section.</p></div></div>
          {blocks.map((block, index) => {
            const meta = blockOptions.find((option) => option.value === block.sectionType)!;
            const fields = block.sectionType === "hero" || block.sectionType === "image_banner"
              ? [["title", "Heading"], ["description", "Description"], ["imageUrl", "Image URL"], ["buttonLabel", "Button label"], ["buttonUrl", "Button URL"]]
              : block.sectionType === "rich_text" || block.sectionType === "faq"
                ? [["title", "Heading"], ["content", block.sectionType === "faq" ? "Questions and answers" : "Content"]]
                : [["title", "Heading"], ["description", "Description"], ["limit", "Number of items"]];
            return (
              <Card key={block.id} className="overflow-hidden">
                <div className="flex items-center justify-between border-b border-border bg-muted/50 px-4 py-3">
                  <div className="flex items-center gap-3"><span className="flex h-7 w-7 items-center justify-center rounded-md bg-background text-xs font-semibold text-muted-foreground">{index + 1}</span><div><p className="text-sm font-semibold text-foreground">{meta.label}</p><p className="text-[11px] text-muted-foreground">{meta.description}</p></div></div>
                  <div className="flex items-center gap-1">
                    <Button type="button" variant="ghost" size="icon" aria-label="Move section up" disabled={index === 0} onClick={() => moveBlock(index, -1)}><ArrowUp size={15}/></Button>
                    <Button type="button" variant="ghost" size="icon" aria-label="Move section down" disabled={index === blocks.length - 1} onClick={() => moveBlock(index, 1)}><ArrowDown size={15}/></Button>
                    <Button type="button" variant="ghost" size="icon" aria-label="Remove section" onClick={() => setBlocks((current) => current.filter((item) => item.id !== block.id))}><Trash2 size={15} className="text-destructive"/></Button>
                  </div>
                </div>
                <div className="grid gap-4 p-4 sm:grid-cols-2">
                  {fields.map(([key, label]) => <div key={key} className={key === "content" || key === "description" ? "sm:col-span-2" : ""}><Label htmlFor={`${block.id}-${key}`}>{label}</Label>{key === "content" || key === "description" ? <Textarea id={`${block.id}-${key}`} rows={key === "content" ? 5 : 3} value={block.payload[key] ?? ""} onChange={(event) => updateBlock(block.id, key, event.target.value)} className="mt-2"/> : <Input id={`${block.id}-${key}`} type={key === "limit" ? "number" : "text"} min={key === "limit" ? 1 : undefined} max={key === "limit" ? 24 : undefined} value={block.payload[key] ?? ""} onChange={(event) => updateBlock(block.id, key, event.target.value)} className="mt-2"/>}</div>)}
                </div>
              </Card>
            );
          })}
          {!blocks.length && <Card className="border-dashed p-10 text-center"><p className="text-sm font-medium text-foreground">No sections yet</p><p className="mt-1 text-xs text-muted-foreground">Add a section to start building this page.</p></Card>}
          <Card className="flex flex-wrap items-center gap-3 p-4">
            <Select value={blockType} onChange={(event) => setBlockType(event.target.value as BlockType)} className="min-w-[190px] flex-1">{blockOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</Select>
            <Button type="button" variant="outline" onClick={() => setBlocks((current) => [...current, makeBlock(blockType)])}><Plus size={15}/> Add section</Button>
          </Card>
        </div>

        <aside className="space-y-4">
          <Card className="space-y-4 p-5">
            <div><h2 className="text-sm font-semibold text-foreground">Publish</h2><p className="mt-1 text-xs text-muted-foreground">Control page visibility.</p></div>
            <div><Label htmlFor="page-status">Status</Label><Select id="page-status" name="status" value={status} onChange={(event) => setStatus(event.target.value)} className="mt-2"><option value="draft">Draft</option><option value="published">Published</option></Select></div>
            <Button type="submit" className="w-full">Save page</Button>
          </Card>
          <Card className="p-5"><h3 className="text-sm font-semibold text-foreground">Available sections</h3><div className="mt-3 space-y-3">{blockOptions.map((option) => <div key={option.value}><p className="text-xs font-medium text-foreground">{option.label}</p><p className="mt-0.5 text-[11px] leading-4 text-muted-foreground">{option.description}</p></div>)}</div></Card>
        </aside>
      </div>
    </form>
  );
}
