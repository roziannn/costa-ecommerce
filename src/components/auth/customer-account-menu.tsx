"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Heart, LogOut, Package, UserRound } from "lucide-react";

type Customer = { id: string; email: string; fullName: string | null };

export default function CustomerAccountMenu({ onNavigate }: { onNavigate?: () => void }) {
  const [user, setUser] = useState<Customer | null>(null);
  const [loaded, setLoaded] = useState(false);
  const router = useRouter();

  useEffect(() => {
    let active = true;
    fetch("/api/auth/customer/me", { cache: "no-store" })
      .then((response) => response.json())
      .then((data: { user: Customer | null }) => { if (active) setUser(data.user); })
      .catch(() => { if (active) setUser(null); })
      .finally(() => { if (active) setLoaded(true); });
    return () => { active = false; };
  }, []);

  async function logout() {
    await fetch("/api/auth/customer/logout", { method: "POST" });
    setUser(null);
    onNavigate?.();
    router.refresh();
    router.push("/");
  }

  if (!loaded) return <span className="h-9 w-20 animate-pulse rounded-full bg-slate-100" />;
  if (!user) return <Link href="/sign-in" onClick={onNavigate} className="rounded-full bg-slate-950 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-700">Masuk</Link>;

  return (
    <div className="flex items-center gap-2">
      <div className="group relative">
        <button type="button" className="flex h-10 items-center gap-2 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100"><UserRound size={15}/></span>
          <span className="max-w-28 truncate">{user.fullName || user.email}</span>
        </button>
        <div className="invisible absolute right-0 top-full z-[90] mt-2 w-52 translate-y-1 rounded-xl border border-slate-200 bg-white p-1 opacity-0 shadow-xl transition group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
          <Link href="/account/profile" className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-xs text-slate-700 hover:bg-slate-50"><UserRound size={14}/> Profil</Link>
          <Link href="/account/orders" className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-xs text-slate-700 hover:bg-slate-50"><Package size={14}/> Transaksi Saya</Link>
          <Link href="/account/favorites" className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-xs text-slate-700 hover:bg-slate-50"><Heart size={14}/> Favorit Saya</Link>
          <button type="button" onClick={logout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-xs text-rose-600 hover:bg-rose-50"><LogOut size={14}/> Keluar</button>
        </div>
      </div>
    </div>
  );
}
