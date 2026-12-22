"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useCreatedProductId } from "@/components/admin/product-create-context";
import { ImagePlus, Loader2, Trash2, UploadCloud } from "lucide-react";

type ProductImage = { id: string; url: string; altText: string | null; sortOrder: string };
type Props = { productId?: string | null; initialImages: ProductImage[]; publicBaseUrl: string };

export default function ProductImageManager({ productId: explicitProductId, initialImages, publicBaseUrl }: Props) {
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
  const galleryImages = images.filter((image) => Number(image.sortOrder) >= 0);

  async function uploadFiles(files: FileList | null, kind: "thumbnail" | "gallery") {
    if (!files?.length) return;
    const selected = kind === "thumbnail" ? [files[0]] : Array.from(files);

    // During Create Product, queue images until createProduct returns a real product ID.
    if (!productId) {
      const validFiles = selected.filter((file) => {
        const extension = file.name.split(".").pop()?.toLowerCase();
        const mimeByExtension: Record<string, string> = {
          jpg: "image/jpeg", jpeg: "image/jpeg", jpe: "image/jpeg",
          png: "image/png", webp: "image/webp", avif: "image/avif",
        };
        const contentType = file.type === "image/jpg" ? "image/jpeg" : (file.type || mimeByExtension[extension ?? ""]);
        return ["image/jpeg", "image/png", "image/webp", "image/avif"].includes(contentType)
          && file.size > 0 && file.size <= 2 * 1024 * 1024;
      });
      if (validFiles.length !== selected.length) {
        setMessage("File tidak valid. Gunakan JPG, PNG, WebP, atau AVIF maksimal 2 MB.");
        return;
      }
      setPendingFiles((current) => [
        ...current.filter((item) => !(kind === "thumbnail" && item.kind === "thumbnail")),
        ...validFiles.map((file) => ({ file, kind })),
      ]);
      setPendingPreview((current) => [
        ...current.filter((item) => !(kind === "thumbnail" && item.kind === "thumbnail")),
        ...validFiles.map((file) => ({ url: URL.createObjectURL(file), name: file.name, kind })),
      ]);
      setMessage("Foto akan diunggah otomatis setelah produk berhasil dibuat.");
      return;
    }

    setBusy(true); setMessage(""); setUploadKind(kind);
    try {
      for (const [fileIndex, file] of selected.entries()) {
        setUploadProgress(0);
        setUploadLabel(selected.length > 1 ? `Mengunggah ${fileIndex + 1} dari ${selected.length}: ${file.name}` : `Mengunggah: ${file.name}`);
        const extension = file.name.split(".").pop()?.toLowerCase();
        const mimeByExtension: Record<string, string> = {
          jpg: "image/jpeg", jpeg: "image/jpeg", jpe: "image/jpeg",
          png: "image/png", webp: "image/webp", avif: "image/avif",
        };
        const contentType = file.type === "image/jpg" ? "image/jpeg" : (file.type || mimeByExtension[extension ?? ""]);
        if (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(contentType)) {
          throw new Error(`Format file tidak didukung (${file.type || extension || "tidak diketahui"}). Gunakan JPG, PNG, WebP, atau AVIF.`);
        }
        if (file.size < 1 || file.size > 2 * 1024 * 1024) {
          throw new Error(`Ukuran file ${(file.size / (1024 * 1024)).toFixed(2)} MB. Maksimal 2 MB per gambar.`);
        }
        const signedResponse = await fetch("/api/admin/products/images/upload", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId, fileName: file.name, contentType, size: file.size, kind }),
        });
        const signed = await signedResponse.json();
        if (!signedResponse.ok) throw new Error(signed.message || "Gagal menyiapkan upload.");
        await new Promise<void>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open("PUT", signed.uploadUrl);
          xhr.setRequestHeader("Content-Type", contentType);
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

  async function removeImage(image: ProductImage) {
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
      <section className="rounded-xl border border-border bg-card p-4 shadow-sm">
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
            <div className="relative h-28 w-28 overflow-hidden rounded-lg border border-border bg-muted"><Image src={thumbnail.url} alt={thumbnail.altText || "Product thumbnail"} fill unoptimized className="object-cover"/></div>
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{thumbnail.altText || "Product thumbnail"}</p><p className="mt-1 text-xs text-muted-foreground">Thumbnail aktif</p></div>
            <button type="button" disabled={busy} onClick={() => void removeImage(thumbnail)} className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-destructive" aria-label="Remove thumbnail"><Trash2 size={16}/></button>
          </div>
        ) : pendingPreview.find((item) => item.kind === "thumbnail") ? <div className="mt-4 flex items-center gap-4"><div className="relative h-28 w-28 overflow-hidden rounded-lg border bg-muted"><Image src={pendingPreview.find((item) => item.kind === "thumbnail")!.url} alt="Preview thumbnail" fill unoptimized className="object-cover"/></div><div><p className="text-sm font-medium">{pendingPreview.find((item) => item.kind === "thumbnail")!.name}</p><p className="text-xs text-muted-foreground">Preview thumbnail</p></div></div> : <div className="mt-4 flex h-32 flex-col items-center justify-center rounded-lg border border-dashed bg-muted/30 text-muted-foreground"><ImagePlus size={22}/><p className="mt-2 text-xs">Belum ada thumbnail</p><p className="mt-1 px-3 text-center text-[11px] text-muted-foreground">Hanya gambar JPG, PNG, WebP, atau AVIF · Maksimal 2 MB per gambar.</p></div>}
      </section>
      <section className="rounded-xl border border-border bg-card p-4 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div><h3 className="text-sm font-semibold">Gallery produk</h3><p className="mt-1 text-xs text-muted-foreground">Foto tambahan yang tampil di halaman detail produk.</p></div>
          <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-border px-3 text-xs font-medium hover:bg-muted">
            {busy && uploadKind === "gallery" ? <Loader2 size={14} className="animate-spin"/> : <UploadCloud size={14}/>} Tambah foto
            <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" disabled={busy} onChange={(event) => { void uploadFiles(event.target.files, "gallery"); event.currentTarget.value = ""; }}/>
          </label>
        </div>
        {busy && uploadKind === "gallery" && uploadLabel && <div className="mt-3 rounded-lg border border-border bg-muted/30 p-3" role="status" aria-live="polite"><div className="mb-2 flex items-center justify-between gap-3"><p className="min-w-0 truncate text-xs font-medium">{uploadLabel}</p><span className="shrink-0 text-xs tabular-nums text-muted-foreground">{uploadProgress}%</span></div><div className="h-2 w-full overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-[width] duration-150" style={{ width: `${uploadProgress}%` }}/></div></div>}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {galleryImages.map((image) => <div key={image.id} className="relative aspect-square overflow-hidden rounded-lg border border-border bg-muted"><Image src={image.url} alt={image.altText || "Product gallery"} fill unoptimized className="object-cover"/><button type="button" disabled={busy} onClick={() => void removeImage(image)} className="absolute right-2 top-2 rounded-md bg-white/90 p-2 text-rose-600 shadow-sm hover:bg-white" aria-label="Hapus foto gallery"><Trash2 size={15}/></button><p className="absolute inset-x-0 bottom-0 truncate bg-black/55 px-2 py-1 text-[10px] text-white">{image.altText || "Foto produk"}</p></div>)}
          {pendingPreview.filter((item) => item.kind === "gallery").map((item) => <div key={item.url} className="relative aspect-square overflow-hidden rounded-lg border border-dashed"><Image src={item.url} alt={item.name} fill unoptimized className="object-cover"/><span className="absolute inset-x-0 bottom-0 truncate bg-black/55 px-2 py-1 text-[10px] text-white">{item.name}</span></div>)}
          {!galleryImages.length && !pendingPreview.some((item) => item.kind === "gallery") && <div className="col-span-full flex h-28 flex-col items-center justify-center rounded-lg border border-dashed text-muted-foreground"><ImagePlus size={20}/><p className="mt-2 text-xs">Belum ada foto gallery</p><p className="mt-1 text-[11px]">Pilih beberapa foto sekaligus.</p></div>}
        </div>
      </section>
      {message && <p role="status" className="rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">{message}</p>}
    </div>
  );
}
