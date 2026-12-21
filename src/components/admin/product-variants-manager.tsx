"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { ImagePlus, Plus, Trash2, UploadCloud } from "lucide-react";
import { useCreatedProduct } from "@/components/admin/product-create-context";

export type ProductVariantInput = {
  id?: string;
  name: string;
  sku: string;
  price: string;
  stock: string;
  isDefault: boolean;
  images?: { id: string; url: string; altText: string | null; sortOrder: string }[];
};

const blankVariant = (): ProductVariantInput => ({
  name: "", sku: "", price: "", stock: "0", isDefault: false,
});

function formatRupiah(value: string) {
  const amount = Number(value);
  if (!value || !Number.isFinite(amount)) return "";
  return `Rp ${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(Math.round(amount))}`;
}

function parseRupiah(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits ? String(Number(digits)) : "";
}

export default function ProductVariantsManager({
  initialVariants = [], productId, publicBaseUrl = "",
}: {
  initialVariants?: ProductVariantInput[]; productId?: string; publicBaseUrl?: string;
}) {
  const createdProduct = useCreatedProduct();
  const [pendingFiles, setPendingFiles] = useState<Record<number, File[]>>({});
  const [previewUrls, setPreviewUrls] = useState<Record<number, string[]>>({});
  const [variants, setVariants] = useState<ProductVariantInput[]>(
    initialVariants.length ? initialVariants : [{ ...blankVariant(), isDefault: true }],
  );
  const json = useMemo(() => JSON.stringify(variants), [variants]);
  const first = variants[0] ?? blankVariant();
  const [uploading, setUploading] = useState<string | null>(null);
  const [galleryMessage, setGalleryMessage] = useState<Record<string, string>>({});

  async function uploadVariantImages(variantId: string, files: File[]) {
    const activeProductId = productId ?? createdProduct?.productId;
    if (!activeProductId || !files.length) return;
    setUploading(variantId); setGalleryMessage((v) => ({ ...v, [variantId]: "" }));
    try {
      for (const file of files) {
        if (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type) || file.size > 2 * 1024 * 1024) throw new Error("Gunakan JPG, PNG, WebP, atau AVIF maksimal 2 MB.");
        const signedResponse = await fetch("/api/admin/products/variants/images/upload", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId: activeProductId, variantId, contentType: file.type, size: file.size }) });
        const signed = await signedResponse.json(); if (!signedResponse.ok) throw new Error(signed.message || "Upload gagal disiapkan.");
        await new Promise<void>((resolve, reject) => { const xhr = new XMLHttpRequest(); xhr.open("PUT", signed.uploadUrl); xhr.setRequestHeader("Content-Type", file.type); xhr.onload = () => xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error("Upload foto gagal.")); xhr.onerror = () => reject(new Error("Koneksi upload gagal.")); xhr.send(file); });
        const savedResponse = await fetch("/api/admin/products/variants/images", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId: activeProductId, variantId, key: signed.key, altText: file.name.replace(/\.[^.]+$/, "") }) });
        const saved = await savedResponse.json(); if (!savedResponse.ok) throw new Error(saved.message || "Gagal menyimpan foto.");
        setVariants((current) => current.map((v, index) => (v.id === variantId || (!v.id && createdProduct?.variantIds[index] === variantId)) ? { ...v, images: [...(v.images ?? []), saved.image] } : v));
      }
    } catch (error) { setGalleryMessage((v) => ({ ...v, [variantId]: error instanceof Error ? error.message : "Upload gagal." })); }
    finally { setUploading(null); }
  }

  useEffect(() => {
    if (!createdProduct) return;
    void (async () => {
      for (const [indexText, files] of Object.entries(pendingFiles)) {
        const variantId = createdProduct.variantIds[Number(indexText)];
        if (variantId && files.length) await uploadVariantImages(variantId, files);
      }
      setPendingFiles({});
      setPreviewUrls({});
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [createdProduct]);

  function selectVariantImages(index: number, files: FileList | null, variantId?: string) {
    if (!files?.length) return;
    const selected = Array.from(files);
    if (variantId) {
      void uploadVariantImages(variantId, selected);
      return;
    }
    setPendingFiles((current) => ({ ...current, [index]: [...(current[index] ?? []), ...selected] }));
    setPreviewUrls((current) => ({ ...current, [index]: [...(current[index] ?? []), ...selected.map((file) => URL.createObjectURL(file))] }));
  }
  async function removeVariantImage(variantId: string, image: NonNullable<ProductVariantInput["images"]>[number]) {
    const activeProductId = productId ?? createdProduct?.productId;
    const key = publicBaseUrl ? image.url.replace(publicBaseUrl.replace(/\/$/, "") + "/", "").split("/").map(decodeURIComponent).join("/") : "";
    if (!activeProductId || !key) {
      setGalleryMessage((v) => ({ ...v, [variantId]: "URL storage tidak cocok." }));
      return;
    }
    const response = await fetch("/api/admin/products/variants/images", {
      method: "DELETE", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId: activeProductId, variantId, imageId: image.id, key }),
    });
    const result = await response.json();
    if (!response.ok) {
      setGalleryMessage((v) => ({ ...v, [variantId]: result.message || "Gagal menghapus foto." }));
      return;
    }
    setVariants((current) => current.map((v, index) =>
      (v.id === variantId || (!v.id && createdProduct?.variantIds[index] === variantId))
        ? { ...v, images: (v.images ?? []).filter((item) => item.id !== image.id) }
        : v
    ));
  }

  function removePendingImage(index: number, previewIndex: number) {
    setPendingFiles((current) => ({ ...current, [index]: (current[index] ?? []).filter((_, i) => i !== previewIndex) }));
    setPreviewUrls((current) => {
      const urls = current[index] ?? [];
      const removedUrl = urls[previewIndex];
      if (removedUrl) URL.revokeObjectURL(removedUrl);
      return { ...current, [index]: urls.filter((_, i) => i !== previewIndex) };
    });
  }

  function update(index: number, patch: Partial<ProductVariantInput>) {
    setVariants((current) => current.map((item, i) => i === index ? { ...item, ...patch } : item));
  }

  function makeDefault(index: number) {
    setVariants((current) => current.map((item, i) => ({ ...item, isDefault: i === index })));
  }

  function remove(index: number) {
    setVariants((current) => {
      const next = current.filter((_, i) => i !== index);
      if (!next.length) return [{ ...blankVariant(), isDefault: true }];
      if (!next.some((item) => item.isDefault)) next[0] = { ...next[0], isDefault: true };
      return next;
    });
  }

  return (
    <div className="space-y-4">
      <input type="hidden" name="variantsJson" value={json}/>
      <input type="hidden" name="sku" value={first.sku}/>
      <input type="hidden" name="price" value={first.price}/>
      <input type="hidden" name="stock" value={first.stock}/>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h2 className="text-sm font-semibold text-foreground">Variasi produk</h2><p className="mt-1 text-xs text-muted-foreground">Setiap variasi memiliki nama, SKU, harga, dan stok sendiri. Contoh: Hitam / 42 atau 500 ml.</p></div>
        <button type="button" onClick={() => setVariants((current) => [...current, blankVariant()])} className="inline-flex h-9 items-center gap-2 rounded-md bg-blue-600 px-3 text-xs font-medium text-white transition-colors hover:bg-blue-700"><Plus size={14}/> Tambah variasi</button>
      </div>
      {variants.map((variant, index) => (
        <section key={variant.id ?? index} className="rounded-lg border border-border bg-card p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between gap-3"><div className="flex items-center gap-2"><span className="text-xs font-semibold">Variasi {index + 1}</span>{variant.isDefault && <span className="rounded-full bg-primary/10 px-2 py-1 text-[10px] font-medium text-primary">Default</span>}</div><div className="flex items-center gap-3">{!variant.isDefault && <button type="button" onClick={() => makeDefault(index)} className="text-[11px] font-medium text-primary hover:underline">Jadikan default</button>}{variants.length > 1 && <button type="button" onClick={() => remove(index)} aria-label={`Hapus variasi ${index + 1}`} className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-destructive"><Trash2 size={14}/></button>}</div></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs font-medium">Nama / opsi variasi<input value={variant.name} onChange={(e) => update(index, { name: e.target.value })} required maxLength={160} placeholder="Contoh: Hitam / Ukuran L" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm font-normal"/></label>
            <label className="space-y-1 text-xs font-medium">SKU<input value={variant.sku} onChange={(e) => update(index, { sku: e.target.value.toUpperCase() })} required minLength={2} maxLength={100} placeholder="COSTA-001-BLK-L" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm font-normal"/></label>
            <label className="space-y-1 text-xs font-medium">Harga (IDR)<input type="text" inputMode="numeric" autoComplete="off" value={formatRupiah(variant.price)} onChange={(e) => update(index, { price: parseRupiah(e.target.value) })} required placeholder="Rp 0" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm font-normal"/></label>
            <label className="space-y-1 text-xs font-medium">Stok<input type="number" min="0" step="1" value={variant.stock} onChange={(e) => update(index, { stock: e.target.value })} required className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm font-normal"/></label>
          </div>
          <div className="mt-4 border-t border-border pt-4">
            <div className="flex items-center justify-between gap-3"><div><h3 className="text-xs font-semibold">Gallery variant ini</h3><p className="mt-1 text-[11px] text-muted-foreground">Foto hanya tampil saat variant ini dipilih.</p></div><label className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-md border border-border px-3 text-[11px] font-medium hover:bg-muted"><UploadCloud size={13}/> Tambah foto<input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" disabled={uploading === variant.id} onChange={(e) => { selectVariantImages(index, e.target.files, variant.id); e.currentTarget.value = ""; }}/></label></div>
            <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">{(variant.images ?? []).map((image) => <div key={image.id} className="relative aspect-square overflow-hidden rounded-md border"><Image src={image.url} alt={image.altText || variant.name} fill unoptimized className="object-cover"/><button type="button" onClick={() => void removeVariantImage(variant.id!, image)} className="absolute right-1 top-1 rounded bg-white/90 p-1 text-rose-600" aria-label="Hapus foto"><Trash2 size={13}/></button></div>)}{(previewUrls[index] ?? []).map((url, previewIndex) => <div key={url + previewIndex} className="relative aspect-square overflow-hidden rounded-md border"><Image src={url} alt={`Preview ${variant.name}`} fill unoptimized className="object-cover"/><button type="button" onClick={() => removePendingImage(index, previewIndex)} className="absolute right-1 top-1 rounded bg-white/90 p-1 text-rose-600 shadow-sm" aria-label="Hapus foto yang dipilih"><Trash2 size={13}/></button></div>)}{!variant.images?.length && !previewUrls[index]?.length && <div className="col-span-full flex h-20 items-center justify-center gap-2 rounded-md border border-dashed text-[11px] text-muted-foreground"><ImagePlus size={15}/> Belum ada foto variant</div>}</div>
          </div>
        </section>
      ))}
    </div>
  );
}
