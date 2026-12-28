"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";

export default function AccountProfileCompletionNotice() {
  const [incomplete, setIncomplete] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/account/profile", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Profil tidak dapat diperiksa.");
        return response.json() as Promise<{ phone?: string; address?: { recipientName?: string; phone?: string; addressLine?: string; city?: string; district?: string | null; province?: string; postalCode?: string | null } | null; addresses?: { recipientName?: string; phone?: string; addressLine?: string; city?: string; district?: string | null; province?: string; postalCode?: string | null }[] }>;
      })
      .then((data) => {
        if (!active) return;
        const addresses = data.addresses?.length ? data.addresses : data.address ? [data.address] : [];
        const hasCompleteAddress = addresses.some((address: {recipientName?:string;phone?:string;addressLine?:string;city?:string;district?:string|null;province?:string;postalCode?:string|null}) =>
          Boolean(address.recipientName?.trim() && address.phone?.trim() && address.addressLine?.trim()
            && address.city?.trim() && address.district?.trim() && address.province?.trim() && address.postalCode?.trim())
        );
        setIncomplete(!(data.phone?.trim() && hasCompleteAddress));
      })
      .catch(() => { if (active) setIncomplete(true); })
      .finally(() => { if (active) setLoaded(true); });
    return () => { active = false; };
  }, []);

  if (!loaded) return null;

  return (
    <div role="status" className={`mt-6 max-w-2xl flex items-start gap-3 border p-4 ${incomplete ? "border-amber-300 bg-amber-50 text-amber-900" : "border-emerald-200 bg-emerald-50 text-emerald-900"}`}>
      {incomplete ? <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-600"/> : <span className="mt-0.5 text-base">✓</span>}
      <div>
        <p className="text-xs font-semibold">{incomplete ? "Profil belum lengkap" : "Profil sudah lengkap"}</p>
        <p className="mt-1 text-[11px] leading-5">{incomplete ? "Lengkapi nomor HP dan alamat utama agar proses checkout dan pengiriman pesanan lebih mudah." : "Informasi kontak dan alamat utama sudah tersimpan dan siap digunakan saat checkout."}</p>
        {incomplete && <Link href="#profile-details" className="mt-2 inline-flex text-xs font-semibold underline underline-offset-2">Lengkapi informasi profil</Link>}
      </div>
    </div>
  );
}
