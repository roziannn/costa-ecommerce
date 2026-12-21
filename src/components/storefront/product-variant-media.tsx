"use client";

import { useState } from "react";
import ProductImageGallery from "@/components/storefront/product-image-gallery";
import ProductPurchaseOptions from "@/components/storefront/product-purchase-options";

type Variant = { id: string; name: string; sku: string; price: string; compareAtPrice: string | null; stock: string; isDefault?: boolean };
type GalleryImage = { url: string; altText: string | null };
export default function ProductVariantMedia({ variants, images, imagesByVariant, productName, fallbackImage }: {
  variants: Variant[]; images: GalleryImage[]; imagesByVariant: Record<string, GalleryImage[]>;
  productName: string; fallbackImage: string;
}) {
  const [selectedId, setSelectedId] = useState(variants.find((v) => v.isDefault)?.id ?? variants[0]?.id ?? "");
  const selectedImages = imagesByVariant[selectedId]?.length ? imagesByVariant[selectedId] : images;
  return <>
    <ProductImageGallery key={selectedId} images={selectedImages} productName={productName} fallbackImage={fallbackImage}/>
    <ProductPurchaseOptions variants={variants} selectedId={selectedId} onSelectedIdChange={setSelectedId}/>
  </>;
}
