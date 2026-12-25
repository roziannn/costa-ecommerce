"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Check, ChevronDown, LoaderCircle, MapPin, Search } from "lucide-react";

type Region = { code: string; name: string };
type RegionResponse = { data?: Region[] };
export type ShippingDestination = {
  id?: number; destination_id?: number; label?: string; name?: string;
  province_name?: string; city_name?: string; district_name?: string;
  subdistrict_name?: string; zip_code?: string; postal_code?: string;
};
type DestinationResponse = { data?: ShippingDestination[]; message?: string };

const API = "/api/regions";

function RegionSelect({
  label,
  placeholder,
  options,
  value,
  onChange,
  disabled = false,
  loading = false,
}: {
  label: string;
  placeholder: string;
  options: Region[];
  value: Region | null;
  onChange: (option: Region | null) => void;
  disabled?: boolean;
  loading?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("id");
    return options.filter((option) => option.name.toLocaleLowerCase("id").includes(normalized));
  }, [options, query]);

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  return (
    <div ref={rootRef} className="relative">
      <label className="mb-2 block text-[11px] font-medium text-slate-700">{label}<span className="ml-1 text-rose-500">*</span></label>
      <div className="relative">
        <input
          value={open ? query : value?.name ?? ""}
          disabled={disabled || loading}
          onFocus={() => { setOpen(true); setQuery(""); }}
          onChange={(event) => { setQuery(event.target.value); setOpen(true); if (value) onChange(null); }}
          onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); if (event.key === "ArrowDown") setOpen(true); }}
          placeholder={loading ? "Memuat data..." : disabled ? "Pilih wilayah sebelumnya" : placeholder}
          className="h-11 w-full border border-slate-200 bg-white px-3 pr-9 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-500 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-slate-400">
          {loading ? <LoaderCircle size={14} className="animate-spin"/> : open ? <Search size={14}/> : <ChevronDown size={14}/>}
        </span>
      </div>
      {open && !disabled && (
        <div className="absolute z-30 mt-1 max-h-60 w-full overflow-y-auto border border-slate-200 bg-white py-1 shadow-xl">
          {filtered.length ? filtered.map((option) => (
            <button
              key={option.code}
              type="button"
              role="option"
              aria-selected={value?.code === option.code}
              onClick={() => { onChange(option); setOpen(false); setQuery(""); }}
              className="flex w-full items-center justify-between px-3 py-2.5 text-left text-xs text-slate-700 transition hover:bg-slate-50"
            >
              <span>{option.name}</span>
              {value?.code === option.code && <Check size={14} className="text-slate-900"/>}
            </button>
          )) : <p className="px-3 py-3 text-xs text-slate-400">Wilayah tidak ditemukan.</p>}
        </div>
      )}
    </div>
  );
}

export type CheckoutFormData = { name: string; email: string; phone: string; address: string; postalCode: string; notes: string; province: string; city: string; district: string; addressId: string };
type SavedAddress = { id:string; label:string; recipientName:string; phone:string; addressLine:string; city:string; district:string; province:string; postalCode:string|null; isDefault:boolean };
const isAddressComplete = (address: SavedAddress) => Boolean(address.recipientName?.trim() && address.phone?.trim() && address.addressLine?.trim() && address.city?.trim() && address.district?.trim() && address.province?.trim() && address.postalCode?.trim());

const normalizeRegionName = (value: string) => value
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .toLocaleLowerCase("id")
  .replace(/\b(kabupaten|kab|kota|kecamatan|kec)\b/g, "")
  .replace(/[^a-z0-9]/g, "");

const normalizePostalCode = (value: string | null | undefined) => (value ?? "").replace(/\D/g, "");

function matchesSavedDestination(item: ShippingDestination, address: SavedAddress) {
  const itemCity = normalizeRegionName(item.city_name ?? "");
  const savedCity = normalizeRegionName(address.city);
  const itemDistrict = normalizeRegionName(item.district_name ?? "");
  const savedDistrict = normalizeRegionName(address.district);
  const itemPostalCode = normalizePostalCode(item.zip_code ?? item.postal_code);
  const savedPostalCode = normalizePostalCode(address.postalCode);

  return Boolean(
    item.id ?? item.destination_id
  ) && itemCity === savedCity && itemDistrict === savedDistrict && itemPostalCode === savedPostalCode;
}

export default function CheckoutForm({ onShippingDestinationChange, onFormChange, onProfileIncompleteChange, accountProfile }: { onShippingDestinationChange?: (destination: ShippingDestination | null) => void; onFormChange?: (data: CheckoutFormData) => void; onProfileIncompleteChange?: (incomplete: boolean) => void; accountProfile?: { name: string; email: string } | null }) {
  const [form, setForm] = useState({ name: accountProfile?.name ?? "", email: accountProfile?.email ?? "", phone: "", address: "", postalCode: "", notes: "", addressId: "" });
  const [provinces, setProvinces] = useState<Region[]>([]);
  const [regencies, setRegencies] = useState<Region[]>([]);
  const [districts, setDistricts] = useState<Region[]>([]);
  const [province, setProvince] = useState<Region | null>(null);
  const [regency, setRegency] = useState<Region | null>(null);
  const [district, setDistrict] = useState<Region | null>(null);
  const [shippingDestinations, setShippingDestinations] = useState<ShippingDestination[]>([]);
  const [shippingDestination, setShippingDestination] = useState<ShippingDestination | null>(null);
  const [loadingShippingDestinations, setLoadingShippingDestinations] = useState(false);
  const [loading, setLoading] = useState({ provinces: true, regencies: false, districts: false });
  const [apiError, setApiError] = useState("");
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [profileLoading, setProfileLoading] = useState(Boolean(accountProfile));
  const [profileIncomplete, setProfileIncomplete] = useState(false);

  useEffect(() => {
    if (!accountProfile) { setProfileLoading(false); return; }
    let active = true;
    fetch("/api/account/profile", { cache: "no-store" })
      .then(async response => { if (!response.ok) throw new Error("Profil belum dapat dimuat."); return response.json(); })
      .then(async (data: { phone?: string; address?: SavedAddress | null; addresses?: SavedAddress[] }) => {
        if (!active) return;
        const addresses = data.addresses?.length ? data.addresses : data.address ? [data.address] : [];
        setSavedAddresses(addresses);
        const a = addresses.find(item => item.isDefault && isAddressComplete(item)) ?? addresses.find(isAddressComplete) ?? null;
        const complete = Boolean(data.phone?.trim() && a);
        setProfileIncomplete(!complete); onProfileIncompleteChange?.(!complete);
        if (!a) return;
        setSelectedAddressId(a.id);
        setForm(current => ({...current,name:a.recipientName,email:accountProfile.email,phone:a.phone,address:a.addressLine,postalCode:a.postalCode??"",addressId:a.id,notes:current.notes}));
        // Destination is resolved after the saved province, city, and district are loaded below.
      })
      .catch(() => { if (active) { setProfileIncomplete(true); onProfileIncompleteChange?.(true); } })
      .finally(() => { if (active) setProfileLoading(false); });
    return () => { active = false; };
  }, [accountProfile, onProfileIncompleteChange, onShippingDestinationChange]);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API}/provinces.json`, { signal: controller.signal })
      .then(async (response) => { if (!response.ok) throw new Error("Gagal memuat provinsi."); return response.json() as Promise<RegionResponse>; })
      .then((result) => setProvinces(result.data ?? []))
      .catch((error: unknown) => { if (error instanceof Error && error.name !== "AbortError") setApiError("Data wilayah belum dapat dimuat. Silakan muat ulang halaman."); })
      .finally(() => setLoading((current) => ({ ...current, provinces: false })));
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const savedAddress = savedAddresses.find(item => item.id === selectedAddressId);
    if (!accountProfile || !savedAddress || province || !provinces.length) return;
    const match = provinces.find(item => item.name.toLocaleLowerCase("id") === savedAddress.province.toLocaleLowerCase("id"));
    if (match) setProvince(match);
  }, [accountProfile, savedAddresses, selectedAddressId, province, provinces]);

  useEffect(() => {
    if (!province) { setRegencies([]); setRegency(null); setDistricts([]); setDistrict(null); return; }
    const controller = new AbortController();
    setLoading((current) => ({ ...current, regencies: true }));
    fetch(`${API}/regencies/${province.code}.json`, { signal: controller.signal })
      .then(async (response) => { if (!response.ok) throw new Error("Gagal memuat kabupaten/kota."); return response.json() as Promise<RegionResponse>; })
      .then((result) => { const items = result.data ?? []; setRegencies(items); const savedAddress = savedAddresses.find(item => item.id === selectedAddressId); if (accountProfile && savedAddress) { const match = items.find(item => item.name.toLocaleLowerCase("id") === savedAddress.city.toLocaleLowerCase("id")); if (match) setRegency(match); } })
      .catch((error: unknown) => { if (error instanceof Error && error.name !== "AbortError") setApiError("Kabupaten/kota gagal dimuat. Coba pilih ulang provinsi."); })
      .finally(() => setLoading((current) => ({ ...current, regencies: false })));
    return () => controller.abort();
  }, [province, accountProfile, savedAddresses, selectedAddressId]);

  useEffect(() => {
    if (!regency) { setDistricts([]); setDistrict(null); return; }
    const controller = new AbortController();
    setLoading((current) => ({ ...current, districts: true }));
    fetch(`${API}/districts/${regency.code}.json`, { signal: controller.signal })
      .then(async (response) => { if (!response.ok) throw new Error("Gagal memuat kecamatan."); return response.json() as Promise<RegionResponse>; })
      .then((result) => { const items = result.data ?? []; setDistricts(items); const savedAddress = savedAddresses.find(item => item.id === selectedAddressId); if (accountProfile && savedAddress) { const match = items.find(item => item.name.toLocaleLowerCase("id") === savedAddress.district.toLocaleLowerCase("id")); if (match) setDistrict(match); } })
      .catch((error: unknown) => { if (error instanceof Error && error.name !== "AbortError") setApiError("Kecamatan gagal dimuat. Coba pilih ulang kabupaten/kota."); })
      .finally(() => setLoading((current) => ({ ...current, districts: false })));
    return () => controller.abort();
  }, [regency, accountProfile, savedAddresses, selectedAddressId]);

  useEffect(() => {
    const savedAddress = savedAddresses.find(item => item.id === selectedAddressId);
    setShippingDestination(null);
    setShippingDestinations([]);
    onShippingDestinationChange?.(null);
    if (!district || !regency || !province) {
      setLoadingShippingDestinations(false);
      return;
    }

    const controller = new AbortController();
    setLoadingShippingDestinations(true);
    setApiError("");

    const searchTerms = savedAddress
      ? [savedAddress.postalCode, `${savedAddress.district} ${savedAddress.city}`].filter((value): value is string => Boolean(value?.trim()))
      : [`${district.name} ${regency.name}`];

    (async () => {
      const allItems = new Map<string, ShippingDestination>();
      for (const term of [...new Set(searchTerms)]) {
        const response = await fetch(`/api/shipping/destinations?search=${encodeURIComponent(term)}`, { signal: controller.signal });
        const result = await response.json() as DestinationResponse;
        if (response.status === 404) continue;
        if (!response.ok) throw new Error(result.message || "Tujuan pengiriman gagal dimuat.");
        for (const [index, item] of (result.data ?? []).entries()) {
          const id = item.id ?? item.destination_id;
          const key = id ? String(id) : `${item.subdistrict_name ?? item.label ?? item.name ?? ""}-${item.zip_code ?? item.postal_code ?? ""}-${index}`;
          allItems.set(key, item);
        }
        if (savedAddress && [...allItems.values()].some(item => matchesSavedDestination(item, savedAddress))) break;
      }

      if (controller.signal.aborted) return;
      const items = [...allItems.values()];
      const normalize = normalizeRegionName;
      const matches = items.filter(item =>
        normalize(item.city_name ?? "") === normalize(regency.name)
        && normalize(item.district_name ?? "") === normalize(district.name)
        && (savedAddress ? matchesSavedDestination(item, savedAddress) : true)
      );
      setShippingDestinations(matches);

      const savedDestination = savedAddress
        ? matches.find(item => matchesSavedDestination(item, savedAddress)) ?? null
        : null;

      if (savedAddress) {
        if (savedDestination) {
          setShippingDestination(savedDestination);
          onShippingDestinationChange?.(savedDestination);
          setApiError("");
        } else {
          setApiError("Tujuan pengiriman belum cocok dengan kecamatan dan kode pos alamat tersimpan. Periksa kembali alamat atau kode pos di profil.");
        }
      } else if (!matches.length) {
        setApiError("Tujuan pengiriman tidak ditemukan untuk kecamatan dan kabupaten/kota ini.");
      } else {
        setApiError("");
      }
    })()
      .catch((error: unknown) => {
        if (error instanceof Error && error.name !== "AbortError" && !controller.signal.aborted) {
          setApiError(error.message || "Tujuan pengiriman RajaOngkir gagal dimuat.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingShippingDestinations(false);
      });

    return () => controller.abort();
  }, [district, regency, province, savedAddresses, selectedAddressId, onShippingDestinationChange]);

  const update = (key: keyof typeof form, value: string) => setForm((current) => ({ ...current, [key]: value }));

  useEffect(() => {
    onFormChange?.({ ...form, province: province?.name ?? "", city: regency?.name ?? "", district: district?.name ?? "" });
  }, [form, province, regency, district, onFormChange]);

  return (
    <form className="mt-6" onSubmit={(event) => event.preventDefault()}>
      {accountProfile ? (
        <div className="space-y-4">
          {profileLoading ? <div className="flex items-center gap-2 border border-slate-200 bg-slate-50 p-4 text-xs text-slate-500"><LoaderCircle size={14} className="animate-spin"/> Memuat alamat tersimpan...</div> : profileIncomplete ? <div role="alert" className="flex items-start gap-3 border border-amber-300 bg-amber-50 p-4 text-amber-900"><AlertTriangle size={17} className="mt-0.5 shrink-0 text-amber-600"/><div className="text-xs"><p className="font-semibold">Alamat belum lengkap</p><p className="mt-1 leading-5">Lengkapi nomor HP dan alamat pengiriman di profil terlebih dahulu. Setelah tersimpan, alamat akan otomatis tersedia di sini.</p><Link href="/account/profile" className="mt-2 inline-flex font-semibold underline underline-offset-2">Lengkapi alamat di profil</Link></div></div> : <div className="space-y-3">
            <div className="flex items-center justify-between gap-3"><p className="text-[11px] font-semibold text-slate-700">Pilih alamat pengiriman</p><Link href="/account/profile" className="text-[11px] font-semibold text-slate-600 underline underline-offset-2">Kelola alamat</Link></div>
            {savedAddresses.filter(isAddressComplete).map(address => <button key={address.id} type="button" onClick={() => {
              setSelectedAddressId(address.id);
              setForm(current => ({...current,name:address.recipientName,email:accountProfile.email,phone:address.phone,address:address.addressLine,postalCode:address.postalCode??"",addressId:address.id,notes:current.notes}));
              setProvince(null);setRegency(null);setDistrict(null);setShippingDestination(null);onShippingDestinationChange?.(null);
            }} className={`w-full border p-4 text-left transition ${selectedAddressId===address.id?"border-slate-950 bg-slate-50":"border-slate-200 hover:border-slate-400"}`}>
              <div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold text-slate-900">{address.label || "Alamat tersimpan"}</span><span className="flex items-center gap-2">{address.isDefault&&<span className="text-[10px] font-semibold text-emerald-700">Utama</span>}{selectedAddressId===address.id&&<Check size={15} className="text-slate-900"/>}</span></div>
              <p className="mt-2 text-xs font-medium text-slate-800">{address.recipientName} · {address.phone}</p><p className="mt-1 text-xs leading-5 text-slate-600">{address.addressLine}, {address.district}, {address.city}, {address.province} {address.postalCode}</p>
            </button>)}
            <p className="flex items-center gap-2 text-[10px] text-slate-500"><MapPin size={13}/> Detail penerima dan wilayah diambil dari alamat tersimpan.</p>
            {selectedAddressId&&<Link href="/account/profile" className="inline-flex text-[11px] font-semibold text-slate-600 underline underline-offset-2">Ubah detail alamat di profil</Link>}
          </div>}
          <label className="block"><span className="mb-2 block text-[11px] font-medium text-slate-700">Catatan pesanan <span className="font-normal text-slate-400">(opsional)</span></span><textarea rows={2} value={form.notes} onChange={event=>update("notes",event.target.value)} placeholder="Catatan untuk penjual atau kurir" className="w-full resize-y border border-slate-200 bg-white px-3 py-3 text-xs outline-none transition placeholder:text-slate-400 focus:border-slate-500"/></label>
        </div>
      ) : (
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block"><span className="mb-2 block text-[11px] font-medium text-slate-700">Nama penerima<span className="ml-1 text-rose-500">*</span></span><input required autoComplete="name" value={form.name} readOnly={Boolean(accountProfile)} onChange={(event) => update("name", event.target.value)} placeholder="Nama lengkap" className="h-11 w-full border border-slate-200 bg-white px-3 text-xs outline-none transition placeholder:text-slate-400 focus:border-slate-500 read-only:bg-slate-50 read-only:text-slate-500"/></label>
        <label className="block"><span className="mb-2 block text-[11px] font-medium text-slate-700">Email<span className="ml-1 text-rose-500">*</span></span><input required type="email" autoComplete="email" value={form.email} readOnly={Boolean(accountProfile)} onChange={(event) => update("email", event.target.value)} placeholder="nama@email.com" className="h-11 w-full border border-slate-200 bg-white px-3 text-xs outline-none transition placeholder:text-slate-400 focus:border-slate-500 read-only:bg-slate-50 read-only:text-slate-500"/></label>
        <label className="block sm:col-span-2"><span className="mb-2 block text-[11px] font-medium text-slate-700">Nomor WhatsApp<span className="ml-1 text-rose-500">*</span></span><input required type="tel" autoComplete="tel" value={form.phone} onChange={(event) => update("phone", event.target.value)} placeholder="08xxxxxxxxxx" className="h-11 w-full border border-slate-200 bg-white px-3 text-xs outline-none transition placeholder:text-slate-400 focus:border-slate-500"/></label>
        <label className="block sm:col-span-2"><span className="mb-2 block text-[11px] font-medium text-slate-700">Alamat lengkap<span className="ml-1 text-rose-500">*</span></span><textarea required rows={3} autoComplete="street-address" value={form.address} onChange={(event) => update("address", event.target.value)} placeholder="Nama jalan, nomor rumah, gedung, RT/RW" className="w-full resize-y border border-slate-200 bg-white px-3 py-3 text-xs outline-none transition placeholder:text-slate-400 focus:border-slate-500"/></label>
        <RegionSelect label="Provinsi" placeholder="Cari provinsi..." options={provinces} value={province} loading={loading.provinces} onChange={(option) => { setProvince(option); setRegency(null); setDistrict(null); setApiError(""); }}/>
        <RegionSelect label="Kabupaten / Kota" placeholder="Cari kabupaten atau kota..." options={regencies} value={regency} disabled={!province} loading={loading.regencies} onChange={(option) => { setRegency(option); setDistrict(null); setApiError(""); }}/>
        <RegionSelect label="Kecamatan" placeholder="Cari kecamatan..." options={districts} value={district} disabled={!regency} loading={loading.districts} onChange={(option) => { setDistrict(option); setApiError(""); }}/>
        {district && <label className="block"><span className="mb-2 block text-[11px] font-medium text-slate-700">Kelurahan / tujuan pengiriman<span className="ml-1 text-rose-500">*</span></span><select required value={String(shippingDestination?.id ?? shippingDestination?.destination_id ?? "")} disabled={loadingShippingDestinations || shippingDestinations.length === 0} onChange={(event) => { const selected = shippingDestinations.find((item) => String(item.id ?? item.destination_id) === event.target.value) ?? null; setShippingDestination(selected); onShippingDestinationChange?.(selected); if (selected?.zip_code || selected?.postal_code) update("postalCode", String(selected.zip_code ?? selected.postal_code)); }} className="h-11 w-full border border-slate-200 bg-white px-3 text-xs outline-none focus:border-slate-500 disabled:bg-slate-50"><option value="">{loadingShippingDestinations ? "Memuat tujuan RajaOngkir..." : shippingDestinations.length ? "Pilih kelurahan / tujuan pengiriman" : "Tujuan pengiriman tidak ditemukan"}</option>{shippingDestinations.map((item, index) => <option key={item.id ?? item.destination_id ?? index} value={String(item.id ?? item.destination_id ?? "")}>{item.subdistrict_name ?? item.label ?? item.name ?? "Tujuan"}{item.zip_code ? ` · ${item.zip_code}` : ""}</option>)}</select><p className="mt-1 text-[10px] text-slate-400">Tujuan ini digunakan untuk menghitung tarif kurir RajaOngkir.</p></label>}
        <label className="block sm:col-span-2"><span className="mb-2 block text-[11px] font-medium text-slate-700">Catatan pesanan <span className="font-normal text-slate-400">(opsional)</span></span><textarea rows={2} value={form.notes} onChange={(event) => update("notes", event.target.value)} placeholder="Catatan untuk penjual atau kurir" className="w-full resize-y border border-slate-200 bg-white px-3 py-3 text-xs outline-none transition placeholder:text-slate-400 focus:border-slate-500"/></label>
      </div>
      )}
      {apiError && <p role="alert" className="mt-4 text-[11px] text-rose-600">{apiError}</p>}
      {!accountProfile && <p className="mt-5 text-[10px] leading-5 text-slate-400">Data wilayah mengikuti referensi administrasi Indonesia. Pilih provinsi terlebih dahulu, kemudian kabupaten/kota dan kecamatan.</p>}
    </form>
  );
}
