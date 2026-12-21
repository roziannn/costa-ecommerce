"use client";

import { createContext, useContext, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";

import { createProduct } from "@/app/admin/products/actions";
import { Button } from "@/components/ui/button";
import { ProductCreateProvider } from "@/components/admin/product-create-context";

const SubmitStateContext = createContext<{ saving: boolean; created: boolean } | null>(null);

export function ProductCreateSubmitButton() {
  const state = useContext(SubmitStateContext);
  if (!state) return null;
  return (
    <Button type="submit" disabled={state.saving || state.created} className="w-full">
      {state.saving && <LoaderCircle size={15} className="mr-2 animate-spin"/>}
      {state.created ? "Membuka halaman edit..." : state.saving ? "Menyimpan produk..." : "Buat produk"}
    </Button>
  );
}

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
  children: ReactNode;
}) {
  const router = useRouter();
  const [createdProduct, setCreatedProduct] = useState<{ productId: string; variantIds: string[] } | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!createdProduct) return;
    router.replace(`/admin/products/${createdProduct.productId}/edit?created=1`);
  }, [createdProduct, router]);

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

  return (
    <ProductCreateProvider value={createdProduct}>
      <SubmitStateContext.Provider value={{ saving, created: Boolean(createdProduct) }}>
        <form onSubmit={handleSubmit} className="space-y-5">
          <fieldset disabled={Boolean(createdProduct)} className="space-y-5 disabled:opacity-60">
            {children}
          </fieldset>
          {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">{error}</p>}
        </form>
      </SubmitStateContext.Provider>
    </ProductCreateProvider>
  );
}
