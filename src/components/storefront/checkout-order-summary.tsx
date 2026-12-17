"use client";

import Image from "next/image";
import { LockKeyhole, Package, Tag, Truck } from "lucide-react";
import { useMemo, useState } from "react";
import type { CartSnapshot } from "@/app/cart/actions";
import type { CheckoutVoucher } from "@/app/checkout/voucher-actions";
import VoucherSelector from "@/components/storefront/voucher-selector";

export type ShippingRate = { courierName: string; courierCode: string; service: string; description: string; cost: number; etd: string };

const money = (value: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);

function calculateDiscount(voucher: CheckoutVoucher | null, subtotal: number) {
  if (!voucher) return 0;
  const type = voucher.discountType.toLowerCase();
  const amount = type.includes("percent") || type.includes("percentage") || type.includes("persen") ? subtotal * voucher.value / 100 : voucher.value;
  return Math.max(0, Math.min(Math.round(amount), subtotal));
}

export default function CheckoutOrderSummary({ cart, vouchers, shippingRate }: {
  cart: CartSnapshot; vouchers: CheckoutVoucher[]; shippingRate: ShippingRate | null;
}) {
  const [voucher, setVoucher] = useState<CheckoutVoucher | null>(null);
  const discount = useMemo(() => calculateDiscount(voucher, cart.subtotal), [voucher, cart.subtotal]);
  const total = Math.max(0, cart.subtotal - discount) + (shippingRate?.cost ?? 0);
  return (
    <aside className="border border-slate-200 bg-white lg:sticky lg:top-28">
      <div className="border-b border-slate-200 px-5 py-5">
        <h2 className="text-sm font-semibold text-slate-950">Ringkasan pesanan</h2>
        <p className="mt-1 text-[11px] text-slate-500">{cart.count} item dalam keranjang</p>
      </div>
      <div className="max-h-[360px] space-y-4 overflow-y-auto px-5 py-5">
        {cart.items.map((item) => <div key={item.id} className="flex gap-3">
          <div className="relative h-[76px] w-[64px] shrink-0 overflow-hidden bg-[#f3f4f1]">
            {item.imageUrl ? <Image unoptimized src={item.imageUrl} alt={item.name} fill sizes="64px" className="object-cover"/> : <div className="flex h-full items-center justify-center"><Package size={17} className="text-slate-300"/></div>}
            <span className="absolute right-0 top-0 flex h-5 min-w-5 items-center justify-center bg-slate-950 px-1 text-[9px] font-semibold text-white">{item.quantity}</span>
          </div>
          <div className="min-w-0 flex-1 pt-1"><p className="line-clamp-2 text-xs font-semibold leading-5 text-slate-900">{item.name}</p><p className="mt-1 text-[10px] text-slate-400">SKU: {item.sku}</p><p className="mt-2 text-xs font-medium text-slate-900">{money(item.price * item.quantity)}</p></div>
        </div>)}
      </div>
      <div className="border-t border-slate-200 px-5 py-5">
        <div className="flex items-center justify-between text-xs"><span className="text-slate-500">Subtotal produk</span><span className="font-medium text-slate-900">{money(cart.subtotal)}</span></div>
        <VoucherSelector vouchers={vouchers} subtotal={cart.subtotal} onSelect={(value) => { setVoucher(value); onVoucherChange?.(value); }}/>
        {voucher && <div className="mt-3 flex items-center justify-between text-xs"><span className="flex items-center gap-1.5 text-emerald-700"><Tag size={12}/> Diskon voucher ({voucher.code})</span><span className="font-medium text-emerald-700">- {money(discount)}</span></div>}
        <div className="mt-3 flex items-center justify-between text-xs"><span className="flex items-center gap-1.5 text-slate-500"><Truck size={13}/> Pengiriman{shippingRate ? ` · ${shippingRate.courierName} ${shippingRate.service}` : ""}</span><span className="font-medium text-slate-900">{shippingRate ? money(shippingRate.cost) : "Pilih layanan"}</span></div>
        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4"><span className="text-sm font-semibold text-slate-900">Total sementara</span><span className="text-base font-semibold text-slate-950">{money(total)}</span></div>
        <p className="mt-3 text-[10px] leading-5 text-slate-400">Total ini merupakan estimasi checkout. Pesanan belum dibuat dan pembayaran belum diproses.</p>
        <div className="mt-5 flex items-center justify-center gap-2 bg-slate-100 px-4 py-3 text-[10px] font-medium text-slate-500"><LockKeyhole size={13}/> Checkout belum mengirim pesanan</div>
      </div>
    </aside>
  );
}
