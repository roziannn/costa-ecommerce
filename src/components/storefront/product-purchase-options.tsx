"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ShoppingBag } from "lucide-react";
import { addToCart } from "@/app/cart/actions";

type Variant = {
  id: string;
  name: string;
  sku: string;
  price: string;
  compareAtPrice: string | null;
  stock: string;
};

const money = (value: number) => new Intl.NumberFormat("id-ID", {
  style: "currency", currency: "IDR", maximumFractionDigits: 0,
}).format(value);

export default function ProductPurchaseOptions({ variants, selectedId: controlledId, onSelectedIdChange }: { variants: Variant[]; selectedId?: string; onSelectedIdChange?: (id: string) => void }) {
  const [internalSelectedId, setInternalSelectedId] = useState(variants.find((variant) => Number(variant.stock) > 0)?.id ?? variants[0]?.id ?? "");
  const selectedId = controlledId ?? internalSelectedId;
  const setSelectedId = (id: string) => { setInternalSelectedId(id); onSelectedIdChange?.(id); };
  const [loading, setLoading] = useState(false);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const selected = variants.find((item) => item.id === selectedId) ?? variants[0];
  const stock = Number(selected?.stock ?? 0);
  const price = Number(selected?.price ?? 0);
  const compareAt = selected?.compareAtPrice ? Number(selected.compareAtPrice) : 0;

  async function handleAdd() {
    if (!selected || stock < 1) return;
    setLoading(true); setError(""); setAdded(false);
    try {
      if (!(await addToCart(selected.id, 1))) {
        router.push("/sign-in?reason=login_required");
        return;
      }
      setAdded(true);
      window.dispatchEvent(new Event("costa-cart-updated"));
      window.setTimeout(() => setAdded(false), 1800);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Produk gagal ditambahkan.");
    } finally { setLoading(false); }
  }

  if (!selected) return <p className="text-sm text-rose-600">Variasi produk belum tersedia.</p>;

  return (
    <div className="mt-6 space-y-4">
      {variants.length > 1 && <div>
        <label htmlFor="product-variant" className="mb-2 block text-xs font-semibold text-slate-800">Pilih variasi</label>
        <select id="product-variant" value={selectedId} onChange={(event) => setSelectedId(event.target.value)} className="h-11 w-full border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-slate-500">
          {variants.map((variant) => <option key={variant.id} value={variant.id} disabled={Number(variant.stock) < 1}>{variant.name}{Number(variant.stock) < 1 ? " — Stok habis" : ""}</option>)}
        </select>
      </div>}
      <div className="flex flex-wrap items-baseline gap-3">
        <span className="text-xl font-semibold text-slate-950">{money(price)}</span>
        {compareAt > price && <span className="text-sm text-slate-400 line-through">{money(compareAt)}</span>}
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs">
        <span className="text-slate-500">SKU: {selected.sku}</span>
        <span className="h-3 w-px bg-slate-200"/>
        {stock > 0 ? <span className="font-medium text-emerald-700"><Check size={13} className="mr-1 inline"/>Tersedia · Stok {stock}</span> : <span className="font-medium text-rose-600">Stok habis</span>}
      </div>
      <button type="button" disabled={stock < 1 || loading} onClick={() => void handleAdd()} className="inline-flex h-12 w-full items-center justify-center gap-2 bg-slate-950 px-6 text-xs font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300">
        {added ? <Check size={16}/> : <ShoppingBag size={16}/>}
        {loading ? "Menambahkan..." : added ? "Berhasil ditambahkan" : "Tambahkan ke keranjang"}
      </button>
      {error && <p role="alert" className="text-[11px] text-rose-600">{error}</p>}
    </div>
  );
}
