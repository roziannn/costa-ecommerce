"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { LoaderCircle, MapPin, Truck } from "lucide-react";
import type { CartSnapshot } from "@/app/cart/actions";
import type { CheckoutVoucher } from "@/app/checkout/voucher-actions";
import CheckoutForm, { type CheckoutFormData, type ShippingDestination } from "@/components/storefront/checkout-form";
import CheckoutOrderSummary, { type ShippingRate } from "@/components/storefront/checkout-order-summary";

type ApiResponse<T> = { data?: T[]; message?: string };

const couriers = ["jne", "sicepat", "ide", "sap", "jnt", "ninja", "tiki", "lion", "anteraja", "pos", "ncs", "rex", "rpx", "sentral", "star", "wahana", "spx"];
const money = (value: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);
const courierBrand: Record<string, { label: string; color: string; background: string }> = {
  jne: { label: "JNE", color: "#07549b", background: "#eaf3fc" },
  sicepat: { label: "SiCepat", color: "#d9272e", background: "#fff0f0" },
  ide: { label: "IDE", color: "#e44b32", background: "#fff1ed" },
  sap: { label: "SAP", color: "#dc2626", background: "#fff1f2" },
  jnt: { label: "J&T", color: "#d71920", background: "#fff0f0" },
  ninja: { label: "ninja", color: "#d71920", background: "#fff0f0" },
  tiki: { label: "TIKI", color: "#07549b", background: "#edf4ff" },
  lion: { label: "LION", color: "#d97706", background: "#fff7e6" },
  anteraja: { label: "anteraja", color: "#e34b35", background: "#fff1ed" },
  pos: { label: "POS", color: "#e87524", background: "#fff4e9" },
  ncs: { label: "NCS", color: "#1d4ed8", background: "#eff6ff" },
  rex: { label: "REX", color: "#dc2626", background: "#fff1f2" },
  rpx: { label: "RPX", color: "#1d4ed8", background: "#eff6ff" },
  sentral: { label: "SENTRAL", color: "#b45309", background: "#fffbeb" },
  star: { label: "STAR", color: "#2563eb", background: "#eff6ff" },
  wahana: { label: "WAHANA", color: "#15803d", background: "#f0fdf4" },
  spx: { label: "SPX", color: "#ee4d2d", background: "#fff1ed" },
};

export default function CheckoutExperience({ cart, vouchers, defaultItemWeightGram, accountProfile }: {
  cart: CartSnapshot; vouchers: CheckoutVoucher[]; defaultItemWeightGram: number;
  accountProfile: { name: string; email: string } | null;
}) {
  const [destination, setDestination] = useState<ShippingDestination | null>(null);
  const [rates, setRates] = useState<ShippingRate[]>([]);
  const [selectedRate, setSelectedRate] = useState<ShippingRate | null>(null);
  const [calculating, setCalculating] = useState(false);
  const [rateError, setRateError] = useState("");
  const [formData, setFormData] = useState<CheckoutFormData>({ name: "", email: "", phone: "", address: "", postalCode: "", notes: "", province: "", city: "", district: "" });
  const [voucherId, setVoucherId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [profileIncomplete, setProfileIncomplete] = useState(Boolean(accountProfile));
  const handleDestinationChange = useCallback((value: ShippingDestination | null) => { setDestination(value); setRates([]); setSelectedRate(null); setRateError(""); }, []);
  const handleProfileIncompleteChange = useCallback((value: boolean) => setProfileIncomplete(value), []);
  const weight = useMemo(() => Math.max(1, Math.ceil(cart.items.reduce((sum, item) => sum + item.quantity * (item.weightGram || defaultItemWeightGram), 0))), [cart.items, defaultItemWeightGram]);

  async function submitCheckout() {
    if (accountProfile && profileIncomplete) { setCheckoutError("Lengkapi alamat utama di halaman profil sebelum checkout."); return; }
    if (!destination || !selectedRate) { setCheckoutError("Pilih alamat pengiriman dan layanan kurir terlebih dahulu."); return; }
    setSubmitting(true); setCheckoutError("");
    try {
      const response = await fetch("/api/checkout", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, destinationId: Number(destination.id ?? destination.destination_id), courierCode: selectedRate.courierCode, courierName: selectedRate.courierName, service: selectedRate.service, shippingCost: selectedRate.cost, voucherId }),
      });
      const result = await response.json() as { paymentUrl?: string; message?: string };
      if (!response.ok || !result.paymentUrl) throw new Error(result.message || "Checkout gagal dibuat.");
      window.location.assign(result.paymentUrl);
    } catch (error) {
      setCheckoutError(error instanceof Error ? error.message : "Checkout gagal diproses.");
      setSubmitting(false);
    }
  }

  async function calculateRates() {
    const destinationId = Number(destination?.id ?? destination?.destination_id);
    if (!destinationId) { setRateError("Pilih alamat tujuan dari hasil pencarian."); return; }
    setCalculating(true); setRateError(""); setRates([]); setSelectedRate(null);
    try {
      const response = await fetch("/api/shipping/rates", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ destinationId, weight, couriers }),
      });
      const result = await response.json() as ApiResponse<ShippingRate>;
      if (!response.ok) throw new Error(result.message || "Ongkos kirim gagal dihitung.");
      const cheapestByCourier = new Map<string, ShippingRate>();
      for (const rate of result.data ?? []) {
        const code = rate.courierCode.toLowerCase();
        const current = cheapestByCourier.get(code);
        if (!current || rate.cost < current.cost) cheapestByCourier.set(code, rate);
      }
      setRates([...cheapestByCourier.values()].sort((a, b) => a.cost - b.cost).slice(0, 5));
      if (!result.data?.length) setRateError("Tidak ada layanan kurir yang tersedia untuk alamat ini.");
    } catch (error) {
      setRateError(error instanceof Error ? error.message : "Terjadi kesalahan saat menghitung ongkir.");
    } finally { setCalculating(false); }
  }

  return (
    <>
      <div className="space-y-6">
        {accountProfile && profileIncomplete && <div role="alert" className="flex items-start gap-3 border border-amber-300 bg-amber-50 p-4 text-amber-900"><AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-600"/><div><p className="text-xs font-semibold">Lengkapi alamat sebelum checkout</p><p className="mt-1 text-[11px] leading-5">Nomor HP dan alamat pengiriman belum lengkap. Lengkapi sekali di profil, lalu alamat akan bisa dipilih otomatis saat checkout.</p><Link href="/account/profile" className="mt-2 inline-flex text-xs font-semibold underline underline-offset-2">Buka halaman profil</Link></div></div>}
        <section className="border border-slate-200 bg-white p-5 sm:p-7">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-950 text-white"><MapPin size={16}/></span>
            <div><h2 className="text-sm font-semibold text-slate-950">Alamat pengiriman</h2><p className="mt-1 text-[11px] text-slate-500">Pilih alamat yang sudah tersimpan di profil.</p></div>
          </div>
          <CheckoutForm accountProfile={accountProfile} onFormChange={setFormData} onShippingDestinationChange={handleDestinationChange} onProfileIncompleteChange={handleProfileIncompleteChange} />
        </section>

        <section className="border border-slate-200 bg-white p-5 sm:p-7">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-950 text-white"><Truck size={16}/></span>
            <div><h2 className="text-sm font-semibold text-slate-950">Pilih pengiriman</h2><p className="mt-1 text-[11px] text-slate-500">Tarif dihitung langsung dari RajaOngkir.</p></div>
          </div>
          <div className="mt-6">
            <p className="text-xs text-slate-600">{destination ? `Tujuan terhubung: ${destination.subdistrict_name ?? destination.label ?? destination.name ?? "Alamat terpilih"}` : "Pilih wilayah penerima hingga kelurahan pada bagian informasi penerima. Tujuan tersebut akan digunakan untuk menghitung ongkir."}</p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[10px] text-slate-400">Estimasi berat paket: {(weight / 1000).toLocaleString("id-ID", { maximumFractionDigits: 2 })} kg</p>
              <button type="button" disabled={!destination || calculating} onClick={calculateRates}
                className="inline-flex h-10 items-center gap-2 bg-slate-950 px-4 text-[11px] font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40">
                {calculating && <LoaderCircle size={13} className="animate-spin"/>} Hitung ongkir
              </button>
            </div>
            <p className="mt-2 text-[10px] leading-5 text-slate-400">Berat paket dihitung dari berat masing-masing produk di katalog dikalikan jumlah item. Tarif akhir dapat berubah mengikuti berat paket aktual.</p>
            {rateError && <p role="alert" className="mt-3 text-[11px] text-rose-600">{rateError}</p>}
            {rates.length > 0 && <div className="mt-5 space-y-2">
              <p className="text-[11px] font-semibold text-slate-800">5 pilihan ongkir termurah</p>
              {rates.map((rate, index) => {
                const active = selectedRate === rate;
                return <button key={`${rate.courierCode}-${rate.service}-${index}`} type="button" onClick={() => setSelectedRate(rate)}
                  className={`flex w-full items-center justify-between gap-3 border p-3 text-left transition ${active ? "border-slate-950 bg-slate-50" : "border-slate-200 hover:border-slate-400"}`}>
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="flex h-12 w-[76px] shrink-0 items-center justify-center rounded-md px-1 text-[11px] font-extrabold tracking-tight" style={{ color: courierBrand[rate.courierCode.toLowerCase()]?.color ?? "#334155", backgroundColor: courierBrand[rate.courierCode.toLowerCase()]?.background ?? "#f1f5f9" }}>
                      {courierBrand[rate.courierCode.toLowerCase()]?.label ?? rate.courierName}
                    </span>
                    <span className="min-w-0"><span className="block text-xs font-semibold text-slate-900">{rate.courierName} · {rate.service}</span><span className="mt-1 block text-[10px] text-slate-500">{rate.description}{rate.etd ? ` · Estimasi ${rate.etd}` : ""}</span></span>
                  </span>
                  <span className="shrink-0 text-xs font-semibold text-slate-950">{money(rate.cost)}</span>
                </button>;
              })}
            </div>}
          </div>
        </section>

        <section className="border border-slate-200 bg-white p-5 sm:p-7">
          <h2 className="text-sm font-semibold text-slate-950">Metode pembayaran</h2>
          <p className="mt-1 text-[11px] text-slate-500">Pembayaran dilanjutkan melalui halaman DOKU Checkout.</p>
          <div className="mt-6 border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold text-slate-800">Metode pembayaran</p>
            <p className="mt-2 text-[11px] leading-5 text-slate-500">Virtual Account, QRIS, dan e-wallet akan ditampilkan sesuai metode yang aktif pada akun DOKU Sandbox merchant.</p>
          </div>
        </section>
      </div>
      <CheckoutOrderSummary cart={cart} vouchers={vouchers} shippingRate={selectedRate} onVoucherChange={(voucher) => setVoucherId(voucher?.id ?? null)} onCheckout={submitCheckout} isSubmitting={submitting} checkoutError={checkoutError} canCheckout={Boolean(!profileIncomplete && destination && selectedRate && formData.name.trim() && formData.email.trim() && formData.phone.trim() && formData.address.trim() && formData.province && formData.city && formData.district)} />
    </>
  );
}
