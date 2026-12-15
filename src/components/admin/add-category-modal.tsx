"use client";
import { useState } from "react";
import { Plus, X } from "lucide-react";
import { createCategory } from "@/app/admin/categories/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
type ParentCategory = { id: string; name: string };
export default function AddCategoryModal({ parentCategories }: { parentCategories: ParentCategory[] }) {
 const [open,setOpen]=useState(false);
 return <><Button type="button" size="sm" className="h-9" onClick={()=>setOpen(true)}><Plus size={15}/> Add category</Button>
 {open && <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/70 p-4 backdrop-blur-sm" onMouseDown={e=>{if(e.target===e.currentTarget)setOpen(false);}}>
 <div role="dialog" aria-modal="true" aria-labelledby="add-category-title" className="w-full max-w-lg rounded-lg border border-border bg-card text-card-foreground shadow-lg">
 <div className="flex items-start justify-between border-b border-border px-6 py-5"><div><h2 id="add-category-title" className="text-base font-semibold">Add category</h2><p className="mt-1 text-sm text-muted-foreground">Create a category or a nested subcategory.</p></div><Button type="button" variant="ghost" size="icon" aria-label="Close" onClick={()=>setOpen(false)}><X size={17}/></Button></div>
 <form action={createCategory} className="space-y-4 px-6 py-5">
 <div className="space-y-2"><Label htmlFor="category-name">Category name <span className="text-destructive">*</span></Label><Input id="category-name" name="name" required minLength={2} maxLength={140} placeholder="e.g. Clothing"/></div>
 <div className="space-y-2"><Label htmlFor="category-parent">Parent category</Label><Select id="category-parent" name="parentId"><option value="">None (main category)</option>{parentCategories.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</Select></div>
 <div className="space-y-2"><Label htmlFor="category-description">Description</Label><Textarea id="category-description" name="description" rows={3} maxLength={2000} placeholder="Optional description"/></div>
 <div className="flex justify-end gap-2 border-t border-border pt-4"><Button type="button" variant="outline" onClick={()=>setOpen(false)}>Cancel</Button><Button type="submit"><Plus size={14}/> Save category</Button></div>
 </form></div></div>}</>;
}