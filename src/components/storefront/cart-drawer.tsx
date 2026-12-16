"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";

import { getCartSnapshot, removeCartItem, updateCartItem, type CartSnapshot } from "@/app/cart/actions";

const emptyCart: CartSnapshot = { items: [], count: 0, subtotal: 0 };
const money = (value: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);

export default function CartDrawer() {
  const [cart, setCart] = useState<CartSnapshot>(emptyCart);
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  const openDrawer = () => {
    setMounted(true);
    window.requestAnimationFrame(() => setOpen(true));
    void refresh();
  };

  const closeDrawer = () => {
    setOpen(false);
    window.setTimeout(() => setMounted(false), 300);
  };

  useEffect(() => {
    if (!mounted) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") closeDrawer(); };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mounted]);

  const refresh = useCallback(async () => {
    try { setCart(await getCartSnapshot()); } catch { /* Keep the last known cart visible. */ }
  }, []);

  useEffect(() => {
    void refresh();
    const onCartChanged = () => { void refresh(); };
    window.addEventListener("costa-cart-updated", onCartChanged);
    return () => window.removeEventListener("costa-cart-updated", onCartChanged);
  }, [refresh]);

  async function changeQuantity(itemId: string, quantity: number) {
    setBusy(itemId); setError("");
    try { setCart(await updateCartItem(itemId, quantity)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Keranjang gagal diperbarui."); }
    finally { setBusy(null); }
  }

  async function removeItem(itemId: string) {
    setBusy(itemId); setError("");
    try { setCart(await removeCartItem(itemId)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Produk gagal dihapus."); }
    finally { setBusy(null); }
  }

  return (
    <>
      <button type="button" onClick={openDrawer} aria-label={`Keranjang, ${cart.count} item`} className="relative flex h-10 w-10 items-center justify-center rounded-full text-slate-700 transition hover:bg-slate-100">
        <ShoppingBag size={18} strokeWidth={1.7}/>
        {cart.count > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-slate-950 px-1 text-[9px] font-semibold leading-none text-white">{cart.count > 99 ? "99+" : cart.count}</span>}
      </button>

      {mounted && <div className="fixed inset-0 z-[100]">
        <button type="button" aria-label="Tutup keranjang" onClick={closeDrawer} className={`absolute inset-0 bg-black/35 transition-opacity duration-300 ease-out ${open ? "opacity-100" : "opacity-0"}`}/>
        <aside role="dialog" aria-modal="true" aria-label="Keranjang belanja" className={`absolute inset-y-0 right-0 flex h-[100dvh] min-h-0 w-full max-w-[480px] flex-col overflow-hidden bg-white shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${open ? "translate-x-0" : "translate-x-full"}`}>
          <div className="flex h-[76px] shrink-0 items-center justify-between border-b border-slate-200 bg-white px-6">
            <div><h2 className="text-base font-semibold text-slate-950">Keranjang</h2><p className="mt-0.5 text-[11px] text-slate-500">{cart.count} item dipilih</p></div>
            <button type="button" aria-label="Tutup" onClick={closeDrawer} className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-black"><X size={18}/></button>
          </div>

          {error && <p role="alert" className="mx-6 mt-4 rounded-md bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>}

          {cart.items.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-50"><ShoppingBag size={22} className="text-slate-400"/></div>
              <h3 className="mt-5 text-sm font-semibold text-slate-900">Keranjang masih kosong</h3>
              <p className="mt-2 text-xs leading-5 text-slate-500">Yuk, temukan produk yang kamu suka dan tambahkan ke keranjang.</p>
              <button type="button" onClick={() => setOpen(false)} className="mt-6 h-10 bg-slate-950 px-5 text-xs font-semibold text-white transition hover:bg-slate-700">Mulai belanja</button>
            </div>
          ) : (
            <>
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6">
                <div className="divide-y divide-slate-100 pb-4">
                  {cart.items.map((item) => <div key={item.id} className={`flex gap-4 py-5 ${busy === item.id ? "opacity-50" : ""}`}>
                    <div className="relative h-24 w-20 shrink-0 overflow-hidden bg-[#f5f5f2]">
                      {item.imageUrl ? <Image unoptimized src={item.imageUrl} alt={item.name} fill sizes="80px" className="object-cover"/> : <div className="flex h-full items-center justify-center"><ShoppingBag size={18} className="text-slate-300"/></div>}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0"><Link href={`/products/${item.productId}`} onClick={() => setOpen(false)} className="line-clamp-2 text-sm font-semibold text-slate-900 hover:underline">{item.name}</Link><p className="mt-1 text-[10px] text-slate-400">SKU: {item.sku}</p></div>
                        <button type="button" aria-label="Hapus produk" disabled={busy === item.id} onClick={() => void removeItem(item.id)} className="shrink-0 p-1 text-slate-400 hover:text-rose-600"><Trash2 size={15}/></button>
                      </div>
                      <p className="mt-2 text-xs font-semibold text-slate-900">{money(item.price)}</p>
                      <div className="mt-3 flex items-center justify-between">
                        <div className="flex h-8 items-center border border-slate-200">
                          <button type="button" aria-label="Kurangi jumlah" disabled={busy === item.id} onClick={() => void changeQuantity(item.id, item.quantity - 1)} className="flex h-7 w-8 items-center justify-center text-slate-600 hover:bg-slate-50"><Minus size={12}/></button>
                          <span className="min-w-7 text-center text-xs tabular-nums">{item.quantity}</span>
                          <button type="button" aria-label="Tambah jumlah" disabled={busy === item.id || item.quantity >= item.stock} onClick={() => void changeQuantity(item.id, item.quantity + 1)} className="flex h-7 w-8 items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-30"><Plus size={12}/></button>
                        </div>
                        <span className="text-[10px] text-slate-400">Stok {item.stock}</span>
                      </div>
                    </div>
                  </div>)}
                </div>
              </div>
              <div className="mt-auto shrink-0 border-t border-slate-200 bg-white px-6 pb-[max(24px,env(safe-area-inset-bottom))] pt-5 shadow-[0_-8px_24px_rgba(15,23,42,0.04)]">
                <div className="flex items-center justify-between text-sm"><span className="text-slate-500">Subtotal</span><span className="font-semibold text-slate-950">{money(cart.subtotal)}</span></div>
                <p className="mt-2 text-[10px] leading-5 text-slate-400">Ongkir dan biaya lainnya dihitung saat checkout.</p>
                <Link href="/checkout" onClick={() => setOpen(false)} className="mt-5 flex h-12 w-full items-center justify-center bg-slate-950 text-xs font-semibold text-white transition hover:bg-slate-700">Lanjut ke checkout</Link>
                <button type="button" onClick={() => setOpen(false)} className="mt-3 w-full py-2 text-xs font-medium text-slate-500 hover:text-slate-900">Lanjut belanja</button>
              </div>
            </>
          )}
        </aside>
      </div>}
    </>
  );
}
