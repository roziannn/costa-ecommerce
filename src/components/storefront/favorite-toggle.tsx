"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import { toggleFavorite } from "@/app/account/favorites/actions";

export default function FavoriteToggle({ productId, initialSaved, signedIn }: { productId: string; initialSaved: boolean; signedIn: boolean }) {
  const [saved, setSaved] = useState(initialSaved);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleClick() {
    if (!signedIn) { window.location.href = "/sign-in"; return; }
    setLoading(true);
    setMessage("");
    try {
      const result = await toggleFavorite(productId);
      setSaved(result.saved);
      setMessage(result.saved ? "Produk ditambahkan ke My Favorite." : "Produk dihapus dari My Favorite.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Gagal memperbarui My Favorite.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-w-0 items-center">
      <button
        type="button"
        onClick={() => void handleClick()}
        disabled={loading}
        aria-label={saved ? "Hapus dari My Favorite" : "Simpan ke My Favorite"}
        aria-pressed={saved}
        title={saved ? "Tersimpan di My Favorite" : "Simpan ke My Favorite"}
        className={"inline-flex h-12 min-w-[124px] items-center justify-center gap-2 border px-4 text-xs font-semibold transition disabled:cursor-wait disabled:opacity-60 " + (saved ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100" : "border-slate-200 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50")}
      >
        <Heart size={16} strokeWidth={1.8} fill={saved ? "currentColor" : "none"} />
        {loading ? "Menyimpan..." : saved ? "Tersimpan" : "Favorit"}
      </button>
      <span role="status" aria-live="polite" className="sr-only">{message}</span>
    </div>
  );
}
