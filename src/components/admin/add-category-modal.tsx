"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { createCategory } from "@/app/admin/categories/actions";

type ParentCategory = { id: string; name: string };

export default function AddCategoryModal({ parentCategories }: { parentCategories: ParentCategory[] }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-blue-600 px-3.5 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700">
        <Plus size={15} /> Add category
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 p-4 backdrop-blur-[2px]" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
          <div role="dialog" aria-modal="true" aria-labelledby="add-category-title" className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h2 id="add-category-title" className="text-base font-semibold text-slate-900">Add category</h2>
                <p className="mt-1 text-xs text-slate-500">Create a category or a nested subcategory.</p>
              </div>
              <button type="button" aria-label="Close" onClick={() => setOpen(false)} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"><X size={17}/></button>
            </div>
            <form action={createCategory} className="space-y-4 px-6 py-5">
              <div>
                <label htmlFor="category-name" className="mb-1.5 block text-xs font-semibold text-slate-700">Category name <span className="text-rose-500">*</span></label>
                <input id="category-name" name="name" required minLength={2} maxLength={140} placeholder="e.g. Clothing" className="h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-300 focus:ring-4 focus:ring-blue-50"/>
              </div>
              <div>
                <label htmlFor="category-parent" className="mb-1.5 block text-xs font-semibold text-slate-700">Parent category</label>
                <select id="category-parent" name="parentId" className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-700 outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-50">
                  <option value="">None (main category)</option>
                  {parentCategories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="category-description" className="mb-1.5 block text-xs font-semibold text-slate-700">Description</label>
                <textarea id="category-description" name="description" rows={3} maxLength={2000} placeholder="Optional description" className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm text-slate-700 outline-none placeholder:text-slate-400 focus:border-blue-300 focus:ring-4 focus:ring-blue-50"/>
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button type="button" onClick={() => setOpen(false)} className="h-10 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-600 transition hover:bg-slate-50">Cancel</button>
                <button type="submit" className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue-600 px-4 text-xs font-semibold text-white transition hover:bg-blue-700"><Plus size={14}/> Save category</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
