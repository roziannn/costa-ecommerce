"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";

export type ProductVariantInput = {
  id?: string;
  name: string;
  sku: string;
  price: string;
  stock: string;
  isDefault: boolean;
};

const blankVariant = (): ProductVariantInput => ({
  name: "", sku: "", price: "", stock: "0", isDefault: false,
});

export default function ProductVariantsManager({
  initialVariants = [],
}: {
  initialVariants?: ProductVariantInput[];
}) {
  const [variants, setVariants] = useState<ProductVariantInput[]>(
    initialVariants.length ? initialVariants : [{ ...blankVariant(), isDefault: true }],
  );
  const json = useMemo(() => JSON.stringify(variants), [variants]);
  const first = variants[0] ?? blankVariant();

  function update(index: number, patch: Partial<ProductVariantInput>) {
    setVariants((current) => current.map((item, i) => i === index ? { ...item, ...patch } : item));
  }

  function makeDefault(index: number) {
    setVariants((current) => current.map((item, i) => ({ ...item, isDefault: i === index })));
  }

  function remove(index: number) {
    setVariants((current) => {
      const next = current.filter((_, i) => i !== index);
      if (!next.length) return [{ ...blankVariant(), isDefault: true }];
      if (!next.some((item) => item.isDefault)) next[0] = { ...next[0], isDefault: true };
      return next;
    });
  }

  return (
    <div className="space-y-4">
      <input type="hidden" name="variantsJson" value={json}/>
      <input type="hidden" name="sku" value={first.sku}/>
      <input type="hidden" name="price" value={first.price}/>
      <input type="hidden" name="stock" value={first.stock}/>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Variasi produk</h2>
          <p className="mt-1 text-xs text-muted-foreground">Setiap variasi memiliki nama, SKU, harga, dan stok sendiri. Contoh: Hitam / 42 atau 500 ml.</p>
        </div>
        <button type="button" onClick={() => setVariants((current) => [...current, blankVariant()])} className="inline-flex h-9 items-center gap-2 rounded-md border border-border px-3 text-xs font-medium hover:bg-muted">
          <Plus size={14}/> Tambah variasi
        </button>
      </div>
      {variants.map((variant, index) => (
        <section key={variant.id ?? index} className="rounded-lg border border-border p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold">Variasi {index + 1}</span>
              {variant.isDefault && <span className="rounded-full bg-primary/10 px-2 py-1 text-[10px] font-medium text-primary">Default</span>}
            </div>
            <div className="flex items-center gap-3">
              {!variant.isDefault && <button type="button" onClick={() => makeDefault(index)} className="text-[11px] font-medium text-primary hover:underline">Jadikan default</button>}
              {variants.length > 1 && <button type="button" onClick={() => remove(index)} aria-label={`Hapus variasi ${index + 1}`} className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-destructive"><Trash2 size={14}/></button>}
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs font-medium">Nama / opsi variasi
              <input value={variant.name} onChange={(e) => update(index, { name: e.target.value })} required maxLength={160} placeholder="Contoh: Hitam / Ukuran L" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm font-normal"/>
            </label>
            <label className="space-y-1 text-xs font-medium">SKU
              <input value={variant.sku} onChange={(e) => update(index, { sku: e.target.value.toUpperCase() })} required minLength={2} maxLength={100} placeholder="COSTA-001-BLK-L" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm font-normal"/>
            </label>
            <label className="space-y-1 text-xs font-medium">Harga (IDR)
              <input type="number" min="1" step="1" value={variant.price} onChange={(e) => update(index, { price: e.target.value })} required className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm font-normal"/>
            </label>
            <label className="space-y-1 text-xs font-medium">Stok
              <input type="number" min="0" step="1" value={variant.stock} onChange={(e) => update(index, { stock: e.target.value })} required className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm font-normal"/>
            </label>
          </div>
        </section>
      ))}
    </div>
  );
}
