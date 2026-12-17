"use client";
import { useState } from "react";
import { X } from "lucide-react";
import { updateCategory } from "@/app/admin/categories/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
type Category={id:string;name:string;description:string|null;parentId:string|null;isActive:boolean};
type ParentCategory={id:string;name:string};
export default function EditCategoryModal({category,parentCategories}:{category:Category;parentCategories:ParentCategory[]}) {
 const [open,setOpen]=useState(false);
 return <><button type="button" onClick={()=>setOpen(true)} className="font-medium text-foreground transition-colors hover:text-primary hover:underline hover:underline-offset-4">{category.name}</button>
 {open && <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/70 p-4 backdrop-blur-sm" onMouseDown={e=>{if(e.target===e.currentTarget)setOpen(false);}}>
 <div role="dialog" aria-modal="true" aria-labelledby={`edit-category-${category.id}`} className="w-full max-w-lg rounded-lg border border-border bg-card text-card-foreground shadow-lg">
 <div className="flex items-start justify-between border-b border-border px-6 py-5"><div><h2 id={`edit-category-${category.id}`} className="text-base font-semibold">Edit category</h2><p className="mt-1 text-sm text-muted-foreground">Update category details and availability.</p></div><Button type="button" variant="ghost" size="icon" aria-label="Close" onClick={()=>setOpen(false)}><X size={17}/></Button></div>
 <form action={updateCategory} className="space-y-4 px-6 py-5"><input type="hidden" name="categoryId" value={category.id}/>
 <div className="space-y-2"><Label htmlFor={`edit-name-${category.id}`}>Category name <span className="text-destructive">*</span></Label><Input id={`edit-name-${category.id}`} name="name" required minLength={2} maxLength={140} defaultValue={category.name}/></div>
 <div className="space-y-2"><Label htmlFor={`edit-parent-${category.id}`}>Parent category</Label><Select id={`edit-parent-${category.id}`} name="parentId" defaultValue={category.parentId??""}><option value="">None (main category)</option>{parentCategories.filter(item=>item.id!==category.id).map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</Select></div>
 <div className="space-y-2"><Label htmlFor={`edit-description-${category.id}`}>Description</Label><Textarea id={`edit-description-${category.id}`} name="description" rows={3} maxLength={2000} defaultValue={category.description??""}/></div>
 <label className="flex items-center justify-between rounded-md border border-border px-4 py-3"><span><span className="block text-sm font-medium">Category status</span><span className="mt-0.5 block text-xs text-muted-foreground">Allow this category to be used in the store.</span></span><input type="checkbox" name="isActive" defaultChecked={category.isActive} className="h-4 w-4 accent-blue-600"/></label>
 <div className="flex justify-end gap-2 border-t border-border pt-4"><Button type="button" variant="outline" onClick={()=>setOpen(false)}>Cancel</Button><Button type="submit">Save changes</Button></div></form></div></div>}</>;
}