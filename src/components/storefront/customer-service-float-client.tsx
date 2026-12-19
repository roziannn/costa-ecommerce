"use client";

import Link from "next/link";
import { useState } from "react";
import { Headset, MessageCircle, X, ArrowUpRight, CircleHelp } from "lucide-react";

export type CustomerServiceContacts = { whatsappNumber?: string; instagramUrl?: string; tiktokUrl?: string; facebookUrl?: string; youtubeUrl?: string; contactEmail?: string };

export default function CustomerServiceFloatClient({ contacts }: { contacts: CustomerServiceContacts }) {
  const [open, setOpen] = useState(false);
  const links = [
    ...(contacts.whatsappNumber ? [{ label: "WhatsApp", description: "Chat langsung dengan Customer Service", href: `https://wa.me/${contacts.whatsappNumber.replace(/\\D/g, "")}` }] : []),
    ...(contacts.instagramUrl ? [{ label: "Instagram", description: "Hubungi kami melalui Instagram", href: contacts.instagramUrl }] : []),
    ...(contacts.tiktokUrl ? [{ label: "TikTok", description: "Kunjungi akun TikTok Costa", href: contacts.tiktokUrl }] : []),
    ...(contacts.facebookUrl ? [{ label: "Facebook", description: "Temukan Costa di Facebook", href: contacts.facebookUrl }] : []),
    ...(contacts.youtubeUrl ? [{ label: "YouTube", description: "Lihat konten Costa di YouTube", href: contacts.youtubeUrl }] : []),
    ...(contacts.contactEmail ? [{ label: "Email", description: contacts.contactEmail, href: `mailto:${contacts.contactEmail}` }] : []),
  ];

  return (
    <div className="fixed bottom-5 right-5 z-[70] flex flex-col items-end gap-3 sm:bottom-7 sm:right-7">
      {open && (
        <div className="w-[min(340px,calc(100vw-2.5rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_18px_60px_rgba(15,23,42,0.18)]">
          <div className="bg-[#111713] px-5 py-4 text-white">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10"><Headset size={19}/></span>
              <div>
                <p className="text-sm font-semibold">Customer Care Costa</p>
                <p className="mt-0.5 text-[11px] text-white/65">Ada yang bisa kami bantu?</p>
              </div>
            </div>
          </div>
          <div className="space-y-2 p-3">
            <Link href="/help" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl p-3 transition hover:bg-slate-50">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-700"><CircleHelp size={17}/></span>
              <span className="min-w-0 flex-1"><span className="block text-xs font-semibold text-slate-900">Pusat Bantuan</span><span className="mt-0.5 block text-[11px] text-slate-500">Temukan jawaban dari FAQ Costa</span></span>
              <ArrowUpRight size={15} className="text-slate-400"/>
            </Link>
            {links.map((item) => (
              <a key={item.label} href={item.href} target={item.href.startsWith("mailto:") ? undefined : "_blank"} rel="noreferrer" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl p-3 transition hover:bg-slate-50">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-700"><MessageCircle size={17}/></span>
                <span className="min-w-0 flex-1"><span className="block text-xs font-semibold text-slate-900">{item.label}</span><span className="mt-0.5 block truncate text-[11px] text-slate-500">{item.description}</span></span>
                <ArrowUpRight size={15} className="text-slate-400"/>
              </a>
            ))}
            {links.length === 0 && <p className="px-3 py-4 text-center text-xs text-slate-500">Kontak Customer Service belum tersedia.</p>}
          </div>
          <p className="border-t border-slate-100 px-5 py-3 text-center text-[10px] text-slate-400">Costa Goods & Living</p>
        </div>
      )}
      <button
        type="button"
        aria-label={open ? "Tutup customer service" : "Buka customer service"}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="group flex h-14 items-center gap-2 rounded-full bg-slate-950 px-4 text-white shadow-[0_8px_28px_rgba(15,23,42,0.24)] transition hover:-translate-y-0.5 hover:bg-slate-800"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10">{open ? <X size={19}/> : <Headset size={19}/>}</span>
        <span className="pr-1 text-xs font-semibold">Butuh bantuan?</span>
      </button>
    </div>
  );
}
