"use client";

import { useMemo, useState } from "react";
import { LoaderCircle, MapPin, Truck } from "lucide-react";
import type { CartSnapshot } from "@/app/cart/actions";
import type { CheckoutVoucher } from "@/app/checkout/voucher-actions";
import CheckoutForm, { type ShippingDestination } from "@/components/storefront/checkout-form";
import CheckoutOrderSummary, { type ShippingRate } from "@/components/storefront/checkout-order-summary";

type ApiResponse<T> = { data?: T[]; message?: string };

const couriers = ["jne", "sicepat", "ide", "sap", "jnt", "ninja", "tiki", "lion", "anteraja", "pos", "ncs", "rex", "rpx", "sentral", "star", "wahana", "spx"];
const money = (value: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);

export default function CheckoutExperience({ cart, vouchers, defaultItemWeightGram }: {
  cart: CartSnapshot; vouchers: CheckoutVoucher[]; defaultItemWeightGram: number;
}) {
  const [destination, setDestination] = useState<ShippingDestination | null>(null);
  const [rates, setRates] = useState<ShippingRate[]>([]);
  const [selectedRate, setSelectedRate] = useState<ShippingRate | null>(null);
  const [calculating, setCalculating] = useState(false);
  const [rateError, setRateError] = useState("");
  const weight = useMemo(() => Math.max(1, Math.ceil(cart.items.reduce((sum, item) => sum + item.quantity, 0) * defaultItemWeightGram)), [cart.items, defaultItemWeightGram]);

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
      setRates(result.data ?? []);
      if (!result.data?.length) setRateError("Tidak ada layanan kurir yang tersedia untuk alamat ini.");
    } catch (error) {
      setRateError(error instanceof Error ? error.message : "Terjadi kesalahan saat menghitung ongkir.");
    } finally { setCalculating(false); }
  }

  return (
    <>
      <div className="space-y-6">
        <section className="border border-slate-200 bg-white p-5 sm:p-7">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-950 text-white"><MapPin size={16}/></span>
            <div><h2 className="text-sm font-semibold text-slate-950">Informasi penerima</h2><p className="mt-1 text-[11px] text-slate-500">Alamat lengkap dan kontak penerima.</p></div>
          </div>
          <CheckoutForm onShippingDestinationChange={(value) => { setDestination(value); setRates([]); setSelectedRate(null); setRateError(""); }} />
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
            <p className="mt-2 text-[10px] leading-5 text-slate-400">Berat saat ini memakai estimasi {defaultItemWeightGram.toLocaleString("id-ID")} gram per item karena berat produk belum diatur di katalog. Tarif akhir dapat berubah mengikuti berat paket aktual.</p>
            {rateError && <p role="alert" className="mt-3 text-[11px] text-rose-600">{rateError}</p>}
            {rates.length > 0 && <div className="mt-5 space-y-2">
              <p className="text-[11px] font-semibold text-slate-800">Pilih layanan pengiriman</p>
              {rates.map((rate, index) => {
                const active = selectedRate === rate;
                return <button key={`${rate.courierCode}-${rate.service}-${index}`} type="button" onClick={() => setSelectedRate(rate)}
                  className={`flex w-full items-center justify-between gap-3 border p-3 text-left transition ${active ? "border-slate-950 bg-slate-50" : "border-slate-200 hover:border-slate-400"}`}>
                  <span className="min-w-0"><span className="block text-xs font-semibold text-slate-900">{rate.courierName} · {rate.service}</span><span className="mt-1 block text-[10px] text-slate-500">{rate.description}{rate.etd ? ` · Estimasi ${rate.etd}` : ""}</span></span>
                  <span className="shrink-0 text-xs font-semibold text-slate-950">{money(rate.cost)}</span>
                </button>;
              })}
            </div>}
          </div>
        </section>

        <section className="border border-slate-200 bg-white p-5 sm:p-7">
          <h2 className="text-sm font-semibold text-slate-950">Metode pembayaran</h2>
          <p className="mt-1 text-[11px] text-slate-500">Metode pembayaran akan tersedia setelah konfigurasi toko diaktifkan.</p>
          <div className="mt-6 flex items-start gap-3 border border-dashed border-slate-200 bg-slate-50 p-4">
            <span className="text-[11px] leading-5 text-slate-500">Pembayaran belum dikonfigurasi. Pesanan belum dapat dikirim atau dibayar dari halaman ini.</span>
          </div>
        </section>
      </div>
      <CheckoutOrderSummary cart={cart} vouchers={vouchers} shippingRate={selectedRate}/>
    </>
  );
}
