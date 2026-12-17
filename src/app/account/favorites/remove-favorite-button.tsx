"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import { useRouter } from "next/navigation";
import { toggleFavorite } from "./actions";

export default function RemoveFavoriteButton({ productId }: { productId: string }) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  async function remove() {
    setLoading(true);
    try { await toggleFavorite(productId); router.refresh(); }
    finally { setLoading(false); }
  }
  return <button type="button" disabled={loading} onClick={() => void remove()} aria-label="Hapus dari My Favorite" title="Hapus dari My Favorite" className="inline-flex h-8 w-8 items-center justify-center rounded-full text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"><Heart size={15} fill="currentColor"/></button>;
}
