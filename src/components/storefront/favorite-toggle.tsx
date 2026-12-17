"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import Link from "next/link";
import { toggleFavorite } from "@/app/account/favorites/actions";

export default function FavoriteToggle({ productId, initialSaved, signedIn }: { productId: string; initialSaved: boolean; signedIn: boolean }) {
  const [saved, setSaved] = useState(initialSaved);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  async function handleClick() {
    if (!signedIn) { window.location.href = "/sign-in"; return; }
    setLoading(true); setMessage("");
    try { const result = await toggleFavorite(productId); setSaved(result.saved); setMessage(result.saved ? "Ditambahkan ke My Favorite" : "Dihapus dari My Favorite"); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Gagal menyimpan favorit."); }
    finally { setLoading(false); }
  }
  return <div className="flex flex-col items-center gap-1">
    <button type="button" onClick={() => void handleClick()} disabled={loading} aria-label={saved ? "Hapus dari favorit" : "Simpan ke favorit"} title={saved ? "Hapus dari My Favorite" : "Simpan ke My Favorite"} className={"inline-flex h-12 w-12 items-center justify-center border transition disabled:opacity-50 " + (saved ? "border-rose-200 bg-rose-50 text-rose-600" : "border-slate-200 text-slate-700 hover:border-rose-300 hover:text-rose-600")}>
      <Heart size={17} strokeWidth={1.6} fill={saved ? "currentColor" : "none"}/>
    </button>
    {message && <span role="status" className="max-w-40 text-center text-[10px] text-slate-500">{message}</span>}
    {!signedIn && <Link href="/sign-in" className="sr-only">Masuk untuk menyimpan favorit</Link>}
  </div>;
}
