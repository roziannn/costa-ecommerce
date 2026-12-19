"use server";

import { and, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { customers, products, stores, wishlistItems, wishlists } from "@/db/schema";
import { getCustomerSession } from "@/lib/auth/customer-session";

async function getWishlistContext() {
  const user = await getCustomerSession();
  if (!user) throw new Error("Silakan masuk untuk menggunakan My Favorite.");
  const [store] = await db.select({ id: stores.id }).from(stores)
    .where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  if (!store) throw new Error("Store tidak ditemukan.");
  const [customer] = await db.select({ id: customers.id }).from(customers)
    .where(and(eq(customers.storeId, store.id), eq(customers.userId, user.id))).limit(1);
  if (!customer) throw new Error("Profil pelanggan tidak ditemukan.");
  await db.insert(wishlists).values({ storeId: store.id, customerId: customer.id, name: "My Favorite" }).onConflictDoNothing();
  const [wishlist] = await db.select({ id: wishlists.id }).from(wishlists)
    .where(and(eq(wishlists.storeId, store.id), eq(wishlists.customerId, customer.id), eq(wishlists.name, "My Favorite"))).limit(1);
  if (!wishlist) throw new Error("My Favorite tidak dapat dibuat.");
  return { storeId: store.id, wishlistId: wishlist.id };
}

export async function toggleFavorite(productId: string) {
  const { storeId, wishlistId } = await getWishlistContext();
  const [product] = await db.select({ id: products.id }).from(products)
    .where(and(eq(products.id, productId), eq(products.storeId, storeId), eq(products.status, "active"))).limit(1);
  if (!product) throw new Error("Produk tidak tersedia.");
  const [existing] = await db.select({ id: wishlistItems.id }).from(wishlistItems)
    .where(and(eq(wishlistItems.wishlistId, wishlistId), eq(wishlistItems.productId, product.id))).limit(1);
  if (existing) {
    await db.delete(wishlistItems).where(eq(wishlistItems.id, existing.id));
    return { saved: false };
  }
  await db.insert(wishlistItems).values({ wishlistId, productId: product.id }).onConflictDoNothing();
  return { saved: true };
}

export async function isFavorite(productId: string) {
  try {
    const { wishlistId } = await getWishlistContext();
    const [item] = await db.select({ id: wishlistItems.id }).from(wishlistItems)
      .where(and(eq(wishlistItems.wishlistId, wishlistId), eq(wishlistItems.productId, productId))).limit(1);
    return Boolean(item);
  } catch {
    return false;
  }
}
