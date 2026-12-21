"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { LoaderCircle } from "lucide-react";

import { createProduct } from "@/app/admin/products/actions";
import { Button } from "@/components/ui/button";
import { ProductCreateProvider } from "@/components/admin/product-create-context";

const messages: Record<string, string> = {
  validation: "Periksa kembali informasi produk dan variasinya.",
  variants: "Pastikan setiap variasi memiliki nama, SKU, harga, stok, dan hanya satu variasi default.",
  discount: "Masukkan diskon antara 1 sampai 99 persen.",
  category: "Kategori yang dipilih tidak valid.",
  duplicate: "SKU sudah digunakan. Gunakan SKU yang berbeda.",
};

export default function ProductCreateFlow({
  children,
}: {
  children: (submitButton: ReactNode) => ReactNode;
}) {
  const [createdProduct, setCreatedProduct] = useState<{ productId: string; variantIds: string[] } | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || createdProduct) return;
    setSaving(true);
    setError("");
    try {
      const result = await createProduct(new FormData(event.currentTarget));
      if (!result.productId) {
        setError(messages[result.error ?? ""] ?? (result.error?.startsWith("validation:") ? `Data tidak valid pada kolom: ${result.error.split(":")[1]}.` : "Produk gagal dibuat. Silakan coba lagi."));
        return;
      }
      setCreatedProduct({ productId: result.productId, variantIds: result.variantIds ?? [] });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Produk gagal dibuat. Silakan coba lagi.");
    } finally {
      setSaving(false);
    }
  }

  const submitButton = (
    <Button type="submit" disabled={saving || Boolean(createdProduct)} className="w-full">
      {saving && <LoaderCircle size={15} className="mr-2 animate-spin"/>}
      {createdProduct ? "Produk berhasil dibuat" : saving ? "Menyimpan produk..." : "Buat produk"}
    </Button>
  );

  return (
    <ProductCreateProvider value={createdProduct}>
    <form onSubmit={handleSubmit} className="space-y-5">
      <fieldset disabled={Boolean(createdProduct)} className="space-y-5 disabled:opacity-60">
        {children(submitButton)}
      </fieldset>
      {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">{error}</p>}
      {createdProduct && (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
          Produk berhasil dibuat. Foto gallery variant sedang diunggah otomatis.
          <Link className="ml-1 font-semibold underline" href={`/admin/products/${createdProduct.productId}/edit?created=1`}>Lanjut ke halaman edit</Link>
        </p>
      )}
    </form>
    </ProductCreateProvider>
  );
}
