"use client";

import Image from "next/image";
import { useState } from "react";

type GalleryImage = { url: string; altText: string | null };

export default function ProductImageGallery({ images, productName, fallbackImage }: {
  images: GalleryImage[];
  productName: string;
  fallbackImage: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeImage = images[activeIndex];
  const activeUrl = activeImage?.url || images[0]?.url || fallbackImage;

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_104px]">
      <div className="relative aspect-[4/5] overflow-hidden bg-[#f5f5f2]">
        <Image unoptimized src={activeUrl} alt={activeImage?.altText || productName} fill priority sizes="(max-width: 640px) 100vw, (max-width: 1024px) 65vw, 55vw" className="object-cover transition-opacity duration-200" />
        {images.length > 1 && <span className="absolute bottom-3 right-3 rounded-full bg-black/60 px-2.5 py-1 text-[10px] font-medium text-white">{activeIndex + 1} / {images.length}</span>}
      </div>
      {images.length > 1 && (
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-1 sm:content-start">
          {images.map((image, index) => (
            <button key={image.url + index} type="button" onClick={() => setActiveIndex(index)} aria-label={`Preview gambar ${index + 1}`} aria-pressed={activeIndex === index} className={`relative aspect-square overflow-hidden bg-[#f5f5f2] outline-none ring-offset-1 transition focus-visible:ring-1 focus-visible:ring-slate-500 ${activeIndex === index ? "ring-1 ring-slate-700" : "opacity-75 hover:opacity-100"}`}>
              <Image unoptimized src={image.url} alt={image.altText || `${productName} - gambar ${index + 1}`} fill sizes="104px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
