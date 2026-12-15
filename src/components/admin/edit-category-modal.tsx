"use client";

import { useState } from "react";
import { Pencil, X } from "lucide-react";
import { updateCategory } from "@/app/admin/categories/actions";

type Category = { id: string; name: string; description: string | null; parentId: string | null; isActive: boolean };
type ParentCategory = { id: string; name: string };

export default function EditCategoryModal({ category, parentCategories }: { category: Category; parentCategories: ParentCategory[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={`Edit ${category.name}`} className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition hover:bg-blue-50 hover:text-blue-600"><Pencil size={15}/></button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 p-4 backdrop-blur-[2px]" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
          <div role="dialog" aria-modal="true" aria-labelledby={`edit-category-${category.id}`} className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5">
              <div><h2 id={`edit-category-${category.id}`} className="text-base font-semibold text-slate-900">Edit category</h2><p className="mt-1 text-xs text-slate-500">Update category details and availability.</p></div>
              <button type="button" aria-label="Close" onClick={() => setOpen(false)} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"><X size={17}/></button>
            </div>
            <form action={updateCategory} className="space-y-4 px-6 py-5">
              <input type="hidden" name="categoryId" value={category.id}/>
              <div><label htmlFor={`edit-name-${category.id}`} className="mb-1.5 block text-xs font-semibold text-slate-700">Category name <span className="text-rose-500">*</span></label><input id={`edit-name-${category.id}`} name="name" required minLength={2} maxLength={140} defaultValue={category.name} className="h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm text-slate-700 outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-50"/></div>
              <div><label htmlFor={`edit-parent-${category.id}`} className="mb-1.5 block text-xs font-semibold text-slate-700">Parent category</label><select id={`edit-parent-${category.id}`} name="parentId" defaultValue={category.parentId ?? ""} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-700 outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-50"><option value="">None (main category)</option>{parentCategories.filter((item) => item.id !== category.id).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
              <div><label htmlFor={`edit-description-${category.id}`} className="mb-1.5 block text-xs font-semibold text-slate-700">Description</label><textarea id={`edit-description-${category.id}`} name="description" rows={3} maxLength={2000} defaultValue={category.description ?? ""} className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm text-slate-700 outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-50"/></div>
              <label className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3">
                <span><span className="block text-xs font-semibold text-slate-700">Category status</span><span className="mt-0.5 block text-[11px] text-slate-500">Allow this category to be used in the store.</span></span>
                <input type="checkbox" name="isActive" defaultChecked={category.isActive} className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"/>
              </label>
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button type="button" onClick={() => setOpen(false)} className="h-10 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-600 transition hover:bg-slate-50">Cancel</button>
                <button type="submit" className="h-10 rounded-xl bg-blue-600 px-4 text-xs font-semibold text-white transition hover:bg-blue-700">Save changes</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
