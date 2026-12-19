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
        return response.json() as Promise<{ phone?: string; address?: { recipientName?: string; phone?: string; addressLine?: string; city?: string; district?: string | null; province?: string; postalCode?: string | null } | null }>;
      })
      .then((data) => {
        if (!active) return;
        const address = data.address;
        setIncomplete(!(
          data.phone?.trim()
          && address?.recipientName?.trim()
          && address?.phone?.trim()
          && address?.addressLine?.trim()
          && address?.city?.trim()
          && address?.district?.trim()
          && address?.province?.trim()
          && address?.postalCode?.trim()
        ));
      })
      .catch(() => { if (active) setIncomplete(true); })
      .finally(() => { if (active) setLoaded(true); });
    return () => { active = false; };
  }, []);

  if (!loaded || !incomplete) return null;

  return (
    <div role="status" className="mt-6 flex items-start gap-3 border border-amber-300 bg-amber-50 p-4 text-amber-900">
      <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-600"/>
      <div>
        <p className="text-xs font-semibold">Profil belum lengkap</p>
        <p className="mt-1 text-[11px] leading-5">Lengkapi nomor HP dan alamat utama agar proses checkout dan pengiriman pesanan lebih mudah.</p>
        <Link href="#profile-details" className="mt-2 inline-flex text-xs font-semibold underline underline-offset-2">Lengkapi informasi profil</Link>
      </div>
    </div>
  );
}
