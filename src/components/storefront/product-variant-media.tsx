"use client";

import { useState, type ReactNode } from "react";
import ProductImageGallery from "@/components/storefront/product-image-gallery";
import ProductPurchaseOptions from "@/components/storefront/product-purchase-options";

type Variant = { id: string; name: string; sku: string; price: string; compareAtPrice: string | null; stock: string; isDefault?: boolean };
type GalleryImage = { url: string; altText: string | null };
export default function ProductVariantMedia({ variants, images, imagesByVariant, productName, fallbackImage, children }: {
  variants: Variant[]; images: GalleryImage[]; imagesByVariant: Record<string, GalleryImage[]>;
  productName: string; fallbackImage: string; children: ReactNode;
}) {
  const [selectedId, setSelectedId] = useState(variants.find((v) => v.isDefault)?.id ?? variants[0]?.id ?? "");
  const selectedImages = imagesByVariant[selectedId]?.length ? imagesByVariant[selectedId] : images;
  return <div className="mt-8 grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
    <ProductImageGallery key={selectedId} images={selectedImages} productName={productName} fallbackImage={fallbackImage}/>
    <div className="flex flex-col pt-1 lg:py-8">
      {children}
      <ProductPurchaseOptions variants={variants} selectedId={selectedId} onSelectedIdChange={setSelectedId}/>
    </div>
  </div>;
}
