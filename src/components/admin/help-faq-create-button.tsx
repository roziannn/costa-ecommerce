"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { saveHelpFaq } from "@/app/admin/help/actions";

const categories = [
  "Pesanan & Pembayaran",
  "Pengiriman",
  "Produk",
  "Pengembalian & Penukaran",
  "Akun",
  "Promo & Voucher",
  "Lainnya",
];

export default function HelpFaqCreateButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button type="button" size="sm" onClick={() => setOpen(true)}>
        <Plus size={14} /> Tambah pertanyaan
      </Button>

      {open && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setOpen(false);
        }}>
          <section role="dialog" aria-modal="true" aria-labelledby="help-faq-modal-title" className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-border bg-background shadow-2xl">
            <div className="sticky top-0 flex items-center justify-between border-b border-border bg-background px-5 py-4">
              <div>
                <h2 id="help-faq-modal-title" className="text-base font-semibold">Tambah pertanyaan bantuan</h2>
                <p className="mt-1 text-xs text-muted-foreground">Pilih kategori, lalu isi pertanyaan dan jawabannya.</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Tutup modal" className="rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground"><X size={18}/></button>
            </div>

            <form action={saveHelpFaq} className="grid gap-4 p-5">
              <label className="grid gap-1.5 text-xs font-medium">
                Kategori bantuan
                <Select name="category" defaultValue="" required>
                  <option value="" disabled>Pilih kategori bantuan</option>
                  {categories.map((category) => <option key={category} value={category}>{category}</option>)}
                </Select>
              </label>
              <label className="grid gap-1.5 text-xs font-medium">
                Urutan tampil
                <Input name="sortOrder" type="number" min="0" defaultValue="0" required/>
              </label>
              <label className="grid gap-1.5 text-xs font-medium">
                Pertanyaan
                <Input name="question" placeholder="Contoh: Bagaimana cara melacak pesanan?" required maxLength={500}/>
              </label>
              <label className="grid gap-1.5 text-xs font-medium">
                Jawaban
                <Textarea name="answer" rows={5} placeholder="Tulis jawaban yang akan dilihat pelanggan..." required maxLength={10000}/>
              </label>
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                <input type="checkbox" name="isActive" defaultChecked className="accent-slate-900"/> Tampilkan di halaman Bantuan
              </label>
              <div className="flex justify-end gap-2 border-t border-border pt-4">
                <Button type="button" size="sm" variant="outline" onClick={() => setOpen(false)}>Batal</Button>
                <Button type="submit" size="sm"><Plus size={14}/> Simpan pertanyaan</Button>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
