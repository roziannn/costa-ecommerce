"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { CheckCircle2, LoaderCircle } from "lucide-react";

import { createProduct } from "@/app/admin/products/actions";
import ProductImageManager from "@/components/admin/product-image-manager";
import { Button, buttonVariants } from "@/components/ui/button";

const messages: Record<string, string> = {
  validation: "Periksa kembali informasi produk dan variasinya.",
  variants: "Pastikan setiap variasi memiliki nama, SKU, harga, stok, dan hanya satu variasi default.",
  discount: "Masukkan diskon antara 1 sampai 99 persen.",
  category: "Kategori yang dipilih tidak valid.",
  duplicate: "SKU sudah digunakan. Gunakan SKU yang berbeda.",
};

export default function ProductCreateFlow({
  children,
  publicBaseUrl,
}: {
  children: ReactNode;
  publicBaseUrl: string;
}) {
  const [productId, setProductId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      const result = await createProduct(new FormData(event.currentTarget));
      if (!result.productId) {
        setError(messages[result.error ?? ""] ?? "Produk gagal dibuat. Silakan coba lagi.");
        return;
      }
      setProductId(result.productId);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Produk gagal dibuat. Silakan coba lagi.");
    } finally {
      setSaving(false);
    }
  }

  return (
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
          <div className="flex items-center gap-2 text-sm font-semibold"><CheckCircle2 size={18}/> Produk berhasil dibuat</div>
          <p className="mt-1 text-xs leading-5">Sekarang upload thumbnail utama dan foto galeri. Kamu bisa melihat preview, mengubah urutan, dan memilih thumbnail dari galeri.</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <ProductImageManager productId={productId} initialImages={[]} publicBaseUrl={publicBaseUrl}/>
        </div>
        <div className="flex justify-end">
          <Link href={`/admin/products/${productId}/edit?created=1`} className={buttonVariants({ className: "min-w-40" })}>Lanjut kelola produk</Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {children}
      {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">{error}</p>}
      <div className="flex justify-end">
        <Button type="submit" disabled={saving || Boolean(productId)} className="min-w-40">
          {saving && <LoaderCircle size={15} className="mr-2 animate-spin"/>}
          {productId ? "Produk berhasil dibuat" : saving ? "Menyimpan produk..." : "Buat produk"}
        </Button>
      </div>
    </form>
  );
}
