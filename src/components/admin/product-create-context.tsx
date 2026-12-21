"use client";

import { createContext, useContext } from "react";

const ProductCreateContext = createContext<string | null>(null);

export function ProductCreateProvider({ productId, children }: { productId: string | null; children: React.ReactNode }) {
  return <ProductCreateContext.Provider value={productId}>{children}</ProductCreateContext.Provider>;
}

export function useCreatedProductId() {
  return useContext(ProductCreateContext);
}
