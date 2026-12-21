"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { useCreatedProductId } from "@/components/admin/product-create-context";
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Star, Trash2, UploadCloud } from "lucide-react";

type ProductImage = { id: string; url: string; altText: string | null; sortOrder: string };
type Props = { productId?: string | null; initialImages: ProductImage[]; publicBaseUrl: string; betweenSections?: ReactNode };

export default function ProductImageManager({ productId: explicitProductId, initialImages, publicBaseUrl, betweenSections }: Props) {
  const createdProductId = useCreatedProductId();
  const productId = explicitProductId === undefined ? createdProductId : explicitProductId;
  const [images, setImages] = useState(initialImages);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadLabel, setUploadLabel] = useState("");
  const [uploadKind, setUploadKind] = useState<"thumbnail" | "gallery" | null>(null);
  const [pendingFiles, setPendingFiles] = useState<{ file: File; kind: "thumbnail" | "gallery" }[]>([]);
  const [pendingPreview, setPendingPreview] = useState<{ url: string; name: string; kind: "thumbnail" | "gallery" }[]>([]);

  useEffect(() => {
    if (!message) return;
    const timeout = window.setTimeout(() => setMessage(""), 3000);
    return () => window.clearTimeout(timeout);
  }, [message]);
  const thumbnail = images.find((image) => Number(image.sortOrder) === -1) ?? null;
  const gallery = images.filter((image) => Number(image.sortOrder) !== -1)
    .sort((a, b) => Number(a.sortOrder) - Number(b.sortOrder));

  async function uploadFiles(files: FileList | null, kind: "thumbnail" | "gallery") {
    if (!files?.length) return;
    setBusy(true); setMessage(""); setUploadKind(kind);
    try {
      const selected = kind === "thumbnail" ? [files[0]] : Array.from(files);
      for (const [fileIndex, file] of selected.entries()) {
        setUploadProgress(0);
        setUploadLabel(selected.length > 1 ? `Mengunggah ${fileIndex + 1} dari ${selected.length}: ${file.name}` : `Mengunggah: ${file.name}`);
        if (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type) || file.size > 2 * 1024 * 1024) {
          throw new Error("File harus berupa gambar JPG, PNG, WebP, atau AVIF dengan ukuran maksimal 2 MB.");
        }
        const signedResponse = await fetch("/api/admin/products/images/upload", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId, fileName: file.name, contentType: file.type, size: file.size, kind }),
        });
        const signed = await signedResponse.json();
        if (!signedResponse.ok) throw new Error(signed.message || "Gagal menyiapkan upload.");
        await new Promise<void>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open("PUT", signed.uploadUrl);
          xhr.setRequestHeader("Content-Type", file.type);
          xhr.upload.addEventListener("progress", (event) => {
            if (event.lengthComputable) setUploadProgress(Math.round((event.loaded / event.total) * 100));
          });
          xhr.addEventListener("load", () => {
            if (xhr.status >= 200 && xhr.status < 300) {
              setUploadProgress(100);
              resolve();
            } else {
              reject(new Error(`Upload ke Tigris gagal (HTTP ${xhr.status}). Periksa izin bucket dan konfigurasi CORS.`));
            }
          });
          xhr.addEventListener("error", () => reject(new Error("Upload ke Tigris gagal. Periksa koneksi, izin bucket, dan konfigurasi CORS.")));
          xhr.addEventListener("abort", () => reject(new Error("Upload dibatalkan.")));
          xhr.send(file);
        });
        const savedResponse = await fetch("/api/admin/products/images", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId, key: signed.key, kind, altText: file.name.replace(/\.[^.]+$/, "") }),
        });
        const saved = await savedResponse.json();
        if (!savedResponse.ok) throw new Error(saved.message || "Gagal menyimpan data gambar.");
        setImages((current) => kind === "thumbnail"
          ? [...current.filter((item) => Number(item.sortOrder) !== -1), saved.image]
          : [...current, saved.image]);
      }
      setMessage(kind === "thumbnail" ? "Thumbnail berhasil diperbarui." : "Gambar gallery berhasil diunggah.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Upload gagal.");
    } finally { setBusy(false); setUploadLabel(""); setUploadKind(null); }
  }

  useEffect(() => {
    if (!productId || !pendingFiles.length || busy) return;
    const queued = pendingFiles;
    setPendingFiles([]);
    setPendingPreview([]);
    void (async () => {
      for (const item of queued) {
        const transfer = new DataTransfer();
        transfer.items.add(item.file);
        await uploadFiles(transfer.files, item.kind);
      }
    })();
  }, [productId]);

  async function persistOrder(nextGallery: ProductImage[], nextThumbnail = thumbnail) {
    const completeGallery = [
      ...nextGallery.filter((image) => image.id !== nextThumbnail?.id && image.id !== thumbnail?.id),
      ...(thumbnail && thumbnail.id !== nextThumbnail?.id ? [thumbnail] : []),
    ];
    const normalizedGallery = completeGallery.map((image, index) => ({ ...image, sortOrder: String(index) }));
    setImages([...(nextThumbnail ? [{ ...nextThumbnail, sortOrder: "-1" }] : []), ...normalizedGallery]);
    const response = await fetch("/api/admin/products/images", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, imageIds: completeGallery.map((image) => image.id), thumbnailId: nextThumbnail?.id ?? null }),
    });
    if (!response.ok) setMessage("Gagal menyimpan urutan gambar.");
  }

  async function removeImage(image: ProductImage) {
    if (!productId) return;
    if (!productId) return;
    const objectKey = publicBaseUrl ? image.url.replace(publicBaseUrl.replace(/\/$/, "") + "/", "").split("/").map(decodeURIComponent).join("/") : "";
    if (!objectKey) { setMessage("URL publik Tigris belum cocok. Gambar tidak dihapus."); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/admin/products/images", {
        method: "DELETE", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, imageId: image.id, key: objectKey }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Gagal menghapus gambar.");
      setImages((current) => current.filter((item) => item.id !== image.id));
      setMessage("Gambar berhasil dihapus.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Gagal menghapus gambar."); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-border p-4">
        <div className="flex items-center justify-between gap-3">
          <div><h3 className="text-sm font-semibold">Thumbnail utama</h3><p className="mt-1 text-xs text-muted-foreground">Gambar utama yang mewakili produk.</p></div>
          <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:opacity-90">
            {busy ? <Loader2 size={14} className="animate-spin"/> : <UploadCloud size={14}/>} Upload thumbnail
            <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" disabled={busy} onChange={(event) => { void uploadFiles(event.target.files, "thumbnail"); event.currentTarget.value = ""; }}/>
          </label>
        </div>
        {busy && uploadKind === "thumbnail" && uploadLabel && (
          <div className="mt-3 rounded-lg border border-border bg-muted/30 p-3" role="status" aria-live="polite">
            <div className="mb-2 flex items-center justify-between gap-3">
              <p className="min-w-0 truncate text-xs font-medium">{uploadLabel}</p>
              <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{uploadProgress}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Upload progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={uploadProgress}>
              <div className="h-full rounded-full bg-primary transition-[width] duration-150 ease-out" style={{ width: `${uploadProgress}%` }}/>
            </div>
            <p className="mt-2 text-[11px] text-muted-foreground">Jangan tutup halaman sampai proses upload selesai.</p>
          </div>
        )}
        {thumbnail ? (
          <div className="mt-4 flex items-center gap-4">
            <div className="relative h-28 w-28 overflow-hidden rounded-lg border bg-muted"><Image src={thumbnail.url} alt={thumbnail.altText || "Product thumbnail"} fill unoptimized className="object-cover"/></div>
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{thumbnail.altText || "Product thumbnail"}</p><p className="mt-1 text-xs text-muted-foreground">Thumbnail aktif</p></div>
            <button type="button" disabled={busy} onClick={() => void removeImage(thumbnail)} className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-destructive" aria-label="Remove thumbnail"><Trash2 size={16}/></button>
          </div>
        ) : pendingPreview.find((item) => item.kind === "thumbnail") ? <div className="mt-4 flex items-center gap-4"><div className="relative h-28 w-28 overflow-hidden rounded-lg border bg-muted"><Image src={pendingPreview.find((item) => item.kind === "thumbnail")!.url} alt="Preview thumbnail" fill unoptimized className="object-cover"/></div><div><p className="text-sm font-medium">{pendingPreview.find((item) => item.kind === "thumbnail")!.name}</p><p className="text-xs text-muted-foreground">Preview thumbnail</p></div></div> : <div className="mt-4 flex h-32 flex-col items-center justify-center rounded-lg border border-dashed bg-muted/30 text-muted-foreground"><ImagePlus size={22}/><p className="mt-2 text-xs">Belum ada thumbnail</p></div>}
      </section>

      <section className="rounded-xl border border-border bg-card p-5 sm:p-6">
        <div><h3 className="text-sm font-semibold">Variasi Produk</h3><p className="mt-1 text-xs text-muted-foreground">Atur pilihan variasi dan foto gallery produk dalam satu bagian.</p></div>
        <div className="mt-4">{betweenSections}</div>
        <div className="mt-5 border-t border-border pt-5">
        <div className="flex items-center justify-between gap-3">
          <div><h3 className="text-sm font-semibold">Gallery produk</h3><p className="mt-1 text-xs text-muted-foreground">Tambahkan beberapa foto dan atur urutannya.</p></div>
          <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-border px-3 text-xs font-medium hover:bg-muted">
            {busy ? <Loader2 size={14} className="animate-spin"/> : <ImagePlus size={14}/>} Add images
            <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" disabled={busy} onChange={(event) => { void uploadFiles(event.target.files, "gallery"); event.currentTarget.value = ""; }}/>
          </label>
        </div>
        {busy && uploadKind === "gallery" && uploadLabel && (
          <div className="mt-3 rounded-lg border border-border bg-muted/30 p-3" role="status" aria-live="polite">
            <div className="mb-2 flex items-center justify-between gap-3">
              <p className="min-w-0 truncate text-xs font-medium">{uploadLabel}</p>
              <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{uploadProgress}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Upload progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={uploadProgress}>
              <div className="h-full rounded-full bg-primary transition-[width] duration-150 ease-out" style={{ width: `${uploadProgress}%` }}/>
            </div>
            <p className="mt-2 text-[11px] text-muted-foreground">Jangan tutup halaman sampai proses upload selesai.</p>
          </div>
        )}
        {gallery.length || pendingPreview.some((item) => item.kind === "gallery") ? <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {gallery.map((image, index) => <div key={image.id} className="overflow-hidden rounded-lg border border-border">
            <div className="relative aspect-square bg-muted"><Image src={image.url} alt={image.altText || "Product gallery image"} fill unoptimized className="object-cover"/></div>
            <div className="flex items-center justify-between gap-1 p-2">
              <span className="truncate text-[11px] text-muted-foreground">Image {index + 1}</span>
              <div className="flex items-center">
                <button type="button" aria-label="Move image up" disabled={busy || index === 0} onClick={() => { const next = [...gallery]; [next[index - 1], next[index]] = [next[index], next[index - 1]]; void persistOrder(next); }} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ArrowUp size={14}/></button>
                <button type="button" aria-label="Move image down" disabled={busy || index === gallery.length - 1} onClick={() => { const next = [...gallery]; [next[index + 1], next[index]] = [next[index], next[index + 1]]; void persistOrder(next); }} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ArrowDown size={14}/></button>
                <button type="button" aria-label="Set as thumbnail" disabled={busy} onClick={() => void persistOrder(gallery, image)} title="Set as thumbnail" className="rounded p-1 hover:bg-muted"><Star size={14}/></button>
                <button type="button" aria-label="Delete image" disabled={busy} onClick={() => void removeImage(image)} className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-destructive"><Trash2 size={14}/></button>
              </div>
            </div>
          </div>)}
        </div> : <div className="mt-4 flex h-32 flex-col items-center justify-center rounded-lg border border-dashed bg-muted/30 text-muted-foreground"><ImagePlus size={22}/><p className="mt-2 text-xs">Belum ada gambar gallery</p></div>}
        </div>
      </section>
      <p className="text-xs text-muted-foreground">Hanya gambar JPG, PNG, WebP, atau AVIF · Maksimal 2 MB per gambar.</p>
      {message && <p role="status" className="rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">{message}</p>}
    </div>
  );
}
