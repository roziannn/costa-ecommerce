"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { LoaderCircle } from "lucide-react";

import { createProduct } from "@/app/admin/products/actions";
import ProductImageManager from "@/components/admin/product-image-manager";
import { Button } from "@/components/ui/button";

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
    if (saving || productId) return;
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
    <form onSubmit={handleSubmit} className="space-y-5">
      <fieldset disabled={Boolean(productId)} className="space-y-5 disabled:opacity-60">
        {children}
      </fieldset>
      {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">{error}</p>}
      <div className="flex justify-end">
        <Button type="submit" disabled={saving || Boolean(productId)} className="min-w-40">
          {saving && <LoaderCircle size={15} className="mr-2 animate-spin"/>}
          {productId ? "Produk berhasil dibuat" : saving ? "Menyimpan produk..." : "Buat produk"}
        </Button>
      </div>
      {productId && (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
          Produk berhasil dibuat. Foto yang dipilih sedang diunggah.
          <Link className="ml-1 font-semibold underline" href={`/admin/products/${productId}/edit?created=1`}>Lanjut ke halaman edit</Link>
        </p>
      )}
      <div className="rounded-xl border border-border bg-card p-5">
        <h2 className="mb-4 text-sm font-semibold">Thumbnail utama &amp; gallery produk</h2>
        <ProductImageManager productId={productId} initialImages={[]} publicBaseUrl={publicBaseUrl}/>
      </div>
    </form>
  );
}
