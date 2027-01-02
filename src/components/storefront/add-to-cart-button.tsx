"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ShoppingBag } from "lucide-react";
import { addToCart } from "@/app/cart/actions";

export default function AddToCartButton({ variantId, disabled }: { variantId: string; disabled: boolean }) {
  const [loading, setLoading] = useState(false);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  async function handleAdd() {
    setLoading(true); setError(""); setAdded(false);
    try {
      if (!(await addToCart(variantId, 1))) {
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

  return <div className="min-w-0">
    <button type="button" disabled={disabled || loading} onClick={() => void handleAdd()} className="inline-flex h-12 w-full items-center justify-center gap-2 bg-slate-950 px-6 text-xs font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300">
      {added ? <Check size={16}/> : <ShoppingBag size={16}/>}
      {loading ? "Menambahkan..." : added ? "Berhasil ditambahkan" : "Tambahkan ke keranjang"}
    </button>
    {error && <p role="alert" className="mt-2 text-[11px] text-rose-600">{error}</p>}
  </div>;
}
