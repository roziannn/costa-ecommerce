"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, MessageCircle, Search } from "lucide-react";
import StorefrontNavbar from "@/components/storefront/storefront-navbar";
import StorefrontFooter from "@/components/storefront/storefront-footer";

const groups = [
  {
    title: "Pemesanan & Produk",
    items: [
      { q: "Bagaimana cara melakukan pemesanan?", a: "Pilih produk yang kamu inginkan, masukkan ke keranjang, lalu lanjutkan ke checkout. Lengkapi informasi penerima dan alamat pengiriman sebelum menyelesaikan pesanan." },
      { q: "Bagaimana jika produk yang saya cari tidak tersedia?", a: "Ketersediaan produk ditampilkan pada halaman produk. Jika membutuhkan informasi lebih lanjut, silakan hubungi tim Costa melalui Instagram resmi." },
      { q: "Apakah saya bisa mengubah pesanan setelah checkout?", a: "Jika ada informasi pesanan yang perlu diperbaiki, segera hubungi tim Costa dengan menyertakan nomor pesanan. Perubahan bergantung pada status pemrosesan pesanan." },
    ],
  },
  {
    title: "Pembayaran",
    items: [
      { q: "Metode pembayaran apa saja yang tersedia?", a: "Pilihan pembayaran yang tersedia akan ditampilkan pada halaman checkout. Silakan pilih metode yang paling sesuai sebelum melanjutkan pembayaran." },
      { q: "Apa yang harus dilakukan jika pembayaran belum terkonfirmasi?", a: "Periksa kembali status pembayaran dan riwayat transaksi pada akunmu. Jika status belum berubah, hubungi tim Costa dengan menyertakan nomor pesanan dan bukti pembayaran." },
    ],
  },
  {
    title: "Pengiriman",
    items: [
      { q: "Bagaimana biaya pengiriman dihitung?", a: "Biaya pengiriman dihitung berdasarkan alamat tujuan, pilihan layanan kurir, dan informasi paket. Estimasi biaya akan ditampilkan saat checkout." },
      { q: "Bagaimana cara mengetahui status pesanan?", a: "Masuk ke akun Costa, lalu buka menu Transaksi Saya untuk melihat informasi dan status pesanan yang terhubung dengan akunmu." },
    ],
  },
  {
    title: "Akun & Bantuan Pesanan",
    items: [
      { q: "Apakah saya perlu memiliki akun untuk berbelanja?", a: "Kamu dapat menjelajahi katalog tanpa masuk. Untuk mengakses fitur akun seperti riwayat transaksi dan daftar favorit, silakan masuk atau buat akun." },
      { q: "Bagaimana jika saya memiliki kendala pada pesanan?", a: "Hubungi tim Costa melalui Instagram @costa.store. Sertakan nomor pesanan dan penjelasan kendala agar kami dapat membantu memeriksanya." },
    ],
  },
];

export default function HelpPage() {
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().toLowerCase();
  const filteredGroups = groups.map((group) => ({
    ...group,
    items: group.items.filter((item) =>
      !normalizedQuery || `${group.title} ${item.q} ${item.a}`.toLowerCase().includes(normalizedQuery)
    ),
  })).filter((group) => group.items.length > 0);

  return (
    <main className="min-h-screen bg-white text-slate-900">
      <StorefrontNavbar siteName="Costa" logoUrl=""/>
      <section className="bg-[#f7f8f6]">
        <div className="mx-auto max-w-[1100px] px-5 py-16 text-center sm:px-8 sm:py-24">
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-400">Costa customer care</p>
          <h1 className="mt-4 font-serif text-5xl italic leading-[1.08] tracking-tight text-slate-950 sm:text-7xl">Ada yang bisa kami bantu?</h1>
          <p className="mx-auto mt-6 max-w-xl text-sm leading-7 text-slate-600 sm:text-base">Temukan jawaban seputar pemesanan, pembayaran, pengiriman, dan pengalaman belanja bersama Costa.</p>
          <div className="relative mx-auto mt-9 max-w-xl">
            <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"/>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari pertanyaan atau topik..." aria-label="Cari bantuan" className="h-13 w-full rounded-full border border-slate-200 bg-white pl-11 pr-5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-slate-400"/>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1000px] px-5 py-14 sm:px-8 sm:py-20">
        {filteredGroups.length ? filteredGroups.map((group) => (
          <div key={group.title} className="mb-12">
            <h2 className="mb-5 font-serif text-2xl italic tracking-tight text-slate-900">{group.title}</h2>
            <div className="divide-y divide-slate-200 border-y border-slate-200">
              {group.items.map((item) => (
                <details key={item.q} className="group py-1">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-5 py-5 text-left text-sm font-medium text-slate-800 marker:content-none">
                    {item.q}
                    <ChevronDown size={17} className="shrink-0 text-slate-400 transition group-open:rotate-180"/>
                  </summary>
                  <p className="max-w-3xl pb-5 pr-8 text-sm leading-7 text-slate-600">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        )) : (
          <div className="py-16 text-center">
            <p className="text-sm font-medium text-slate-800">Pertanyaan belum ditemukan.</p>
            <p className="mt-2 text-sm text-slate-500">Coba kata kunci lain atau hubungi tim Costa.</p>
          </div>
        )}
      </section>

      <section className="bg-[#f3f4f1]">
        <div className="mx-auto flex max-w-[1000px] flex-col gap-6 px-5 py-12 sm:px-8 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-400">Need a hand?</p>
            <h2 className="mt-3 font-serif text-3xl italic tracking-tight text-slate-900">Belum menemukan jawaban?</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">Tim Costa siap membantu menjawab pertanyaanmu.</p>
          </div>
          <Link href="https://www.instagram.com/costa.store/" target="_blank" rel="noreferrer" className="inline-flex h-11 shrink-0 items-center justify-center gap-3 bg-slate-950 px-5 text-xs font-semibold text-white transition hover:bg-slate-700">Hubungi Costa <MessageCircle size={15}/></Link>
        </div>
      </section>
      <StorefrontFooter siteName="Costa"/>
    </main>
  );
}
