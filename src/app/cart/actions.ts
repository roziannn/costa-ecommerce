"use server";

import { createHash, randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { cookies } from "next/headers";

import { db } from "@/db/client";
import { getCustomerSession } from "@/lib/auth/customer-session";
import { cartItems, carts, inventories, productImages, productVariants, products, stores } from "@/db/schema";

const COOKIE_NAME = "costa_cart";
const STORE_SLUG = "costa-demo";

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

async function getStore() {
  const [store] = await db.select({ id: stores.id }).from(stores)
    .where(and(eq(stores.slug, STORE_SLUG), eq(stores.status, "active"))).limit(1);
  if (!store) throw new Error("Store tidak ditemukan.");
  return store;
}

async function getOrCreateCart(storeId: string) {
  const cookieStore = await cookies();
  let token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) {
    token = randomBytes(32).toString("hex");
    cookieStore.set(COOKIE_NAME, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30 });
  }

  let tokenHash = hashToken(token);
  let [cart] = await db.select({ id: carts.id }).from(carts)
    .where(and(eq(carts.storeId, storeId), eq(carts.guestTokenHash, tokenHash), eq(carts.status, "active"))).limit(1);
  if (cart) return cart;

  // guest_token_hash is globally unique. If this browser token belongs to an
  // inactive/old cart, rotate the cookie instead of repeatedly conflicting
  // with the existing unique row.
  const [previousCart] = await db.select({ id: carts.id, storeId: carts.storeId, status: carts.status })
    .from(carts).where(eq(carts.guestTokenHash, tokenHash)).limit(1);

  if (previousCart) {
    token = randomBytes(32).toString("hex");
    tokenHash = hashToken(token);
    cookieStore.set(COOKIE_NAME, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30 });
  }

  const [createdCart] = await db.insert(carts)
    .values({ storeId, guestTokenHash: tokenHash, status: "active" })
    .onConflictDoNothing()
    .returning({ id: carts.id });

  if (createdCart) return createdCart;

  // Handle a concurrent request that created the same active cart first.
  const [existingCart] = await db.select({ id: carts.id }).from(carts)
    .where(and(eq(carts.storeId, storeId), eq(carts.guestTokenHash, tokenHash), eq(carts.status, "active"))).limit(1);

  if (existingCart) return existingCart;
  throw new Error("Keranjang tidak dapat dibuat. Silakan muat ulang halaman untuk membuat sesi keranjang baru.");
}

export type CartSnapshot = {
  items: Array<{ id: string; variantId: string; productId: string; name: string; imageUrl: string | null; sku: string; price: number; quantity: number; stock: number; weightGram: number }>;
  count: number;
  subtotal: number;
};

export async function getCartSnapshot(): Promise<CartSnapshot> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return { items: [], count: 0, subtotal: 0 };
  const store = await getStore();
  const [cart] = await db.select({ id: carts.id }).from(carts)
    .where(and(eq(carts.storeId, store.id), eq(carts.guestTokenHash, hashToken(token)), eq(carts.status, "active"))).limit(1);
  if (!cart) return { items: [], count: 0, subtotal: 0 };

  const rows = await db.select({
    id: cartItems.id, variantId: productVariants.id, productId: products.id,
    name: products.name, sku: productVariants.sku, price: productVariants.price, weightGram: products.weightGram,
    quantity: cartItems.quantity, stock: inventories.quantityOnHand, imageUrl: productImages.url,
  }).from(cartItems)
    .innerJoin(productVariants, eq(productVariants.id, cartItems.variantId))
    .innerJoin(products, eq(products.id, productVariants.productId))
    .leftJoin(inventories, and(eq(inventories.variantId, productVariants.id), eq(inventories.storeId, store.id)))
    .leftJoin(productImages, and(eq(productImages.productId, products.id), eq(productImages.storeId, store.id), eq(productImages.sortOrder, "0")))
    .where(eq(cartItems.cartId, cart.id));

  const items = rows.map((row) => ({ ...row, price: Number(row.price), quantity: Number(row.quantity), stock: Number(row.stock ?? 0), weightGram: Number(row.weightGram ?? 1000) }));
  return { items, count: items.reduce((sum, item) => sum + item.quantity, 0), subtotal: items.reduce((sum, item) => sum + item.price * item.quantity, 0) };
}

/** Mengembalikan null bila belum login; pemanggil mengarahkan ke halaman masuk. */
export async function addToCart(variantId: string, quantity = 1): Promise<CartSnapshot | null> {
  if (!(await getCustomerSession())) return null;
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) throw new Error("Jumlah produk tidak valid.");
  const store = await getStore();
  const [variant] = await db.select({ id: productVariants.id, stock: inventories.quantityOnHand })
    .from(productVariants)
    .innerJoin(products, and(eq(products.id, productVariants.productId), eq(products.storeId, store.id), eq(products.status, "active")))
    .leftJoin(inventories, and(eq(inventories.variantId, productVariants.id), eq(inventories.storeId, store.id)))
    .where(and(eq(productVariants.id, variantId), eq(productVariants.storeId, store.id), eq(productVariants.isActive, true))).limit(1);
  if (!variant) throw new Error("Produk tidak tersedia.");
  const cart = await getOrCreateCart(store.id);
  const [existing] = await db.select({ id: cartItems.id, quantity: cartItems.quantity }).from(cartItems)
    .where(and(eq(cartItems.cartId, cart.id), eq(cartItems.variantId, variantId))).limit(1);
  const nextQuantity = Number(existing?.quantity ?? 0) + quantity;
  if (nextQuantity > Number(variant.stock ?? 0)) throw new Error("Jumlah melebihi stok yang tersedia.");
  if (existing) {
    await db.update(cartItems).set({ quantity: String(nextQuantity), updatedAt: new Date() }).where(eq(cartItems.id, existing.id));
  } else {
    await db.insert(cartItems).values({ cartId: cart.id, variantId, quantity: String(quantity) });
  }
  return getCartSnapshot();
}

export async function updateCartItem(itemId: string, quantity: number) {
  const store = await getStore();
  const cart = await getOrCreateCart(store.id);
  if (!Number.isInteger(quantity) || quantity < 1) return removeCartItem(itemId);
  const [item] = await db.select({ id: cartItems.id, stock: inventories.quantityOnHand }).from(cartItems)
    .innerJoin(productVariants, eq(productVariants.id, cartItems.variantId))
    .leftJoin(inventories, and(eq(inventories.variantId, productVariants.id), eq(inventories.storeId, store.id)))
    .where(and(eq(cartItems.id, itemId), eq(cartItems.cartId, cart.id))).limit(1);
  if (!item) throw new Error("Item keranjang tidak ditemukan.");
  if (quantity > Number(item.stock ?? 0)) throw new Error("Jumlah melebihi stok yang tersedia.");
  await db.update(cartItems).set({ quantity: String(quantity), updatedAt: new Date() }).where(eq(cartItems.id, item.id));
  return getCartSnapshot();
}

export async function removeCartItem(itemId: string) {
  const store = await getStore();
  const cart = await getOrCreateCart(store.id);
  await db.delete(cartItems).where(and(eq(cartItems.id, itemId), eq(cartItems.cartId, cart.id)));
  return getCartSnapshot();
}
