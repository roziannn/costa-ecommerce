"use client";

import { createContext, useContext } from "react";

type CreatedProduct = { productId: string; variantIds: string[] } | null;
const ProductCreateContext = createContext<CreatedProduct>(null);

export function ProductCreateProvider({ value, children }: { value: CreatedProduct; children: React.ReactNode }) {
  return <ProductCreateContext.Provider value={value}>{children}</ProductCreateContext.Provider>;
}

export function useCreatedProduct() {
  return useContext(ProductCreateContext);
}

export function useCreatedProductId() {
  return useContext(ProductCreateContext)?.productId ?? null;
}
