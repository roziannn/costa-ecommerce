import Link from "next/link";
import Image from "next/image";
import { and, asc, eq } from "drizzle-orm";
import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { ArrowLeft, Heart, ShoppingBag, Trash2 } from "lucide-react";
import { db } from "@/db/client";
import { customers, productImages, productVariants, products, stores, wishlistItems, wishlists } from "@/db/schema";
import StorefrontNavbar from "@/components/storefront/storefront-navbar";
import RemoveFavoriteButton from "./remove-favorite-button";

export const dynamic = "force-dynamic";
const money = (value: string, currency: string) => new Intl.NumberFormat("id-ID", { style: "currency", currency, maximumFractionDigits: 0 }).format(Number(value) || 0);

export default async function MyFavoritePage() {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");
  const user = await currentUser();
  const email = user?.emailAddresses.find((item) => item.id === user.primaryEmailAddressId)?.emailAddress ?? user?.emailAddresses[0]?.emailAddress;
  const [store] = await db.select({ id: stores.id, defaultCurrency: stores.defaultCurrency }).from(stores).where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  if (!email || !store) return <main className="min-h-screen bg-[#fafaf8]"><StorefrontNavbar siteName="Costa" logoUrl=""/><div className="mx-auto max-w-5xl px-5 py-16 text-sm text-slate-500">Profil pelanggan belum tersedia.</div></main>;
  const [customer] = await db.select({ id: customers.id }).from(customers).where(and(eq(customers.storeId, store.id), eq(customers.email, email))).limit(1);
  const [wishlist] = customer ? await db.select({ id: wishlists.id }).from(wishlists).where(and(eq(wishlists.storeId, store.id), eq(wishlists.customerId, customer.id), eq(wishlists.name, "My Favorite"))).limit(1) : [];
  const items = wishlist ? await db.select({
    id: products.id, name: products.name, slug: products.slug, variantId: productVariants.id, price: productVariants.price,
    imageUrl: productImages.url, imageAlt: productImages.altText,
  }).from(wishlistItems)
    .innerJoin(products, and(eq(products.id, wishlistItems.productId), eq(products.storeId, store.id)))
    .leftJoin(productVariants, and(eq(productVariants.productId, products.id), eq(productVariants.storeId, store.id), eq(productVariants.isDefault, true), eq(productVariants.isActive, true)))
    .leftJoin(productImages, and(eq(productImages.productId, products.id), eq(productImages.storeId, store.id), eq(productImages.sortOrder, "0")))
    .where(eq(wishlistItems.wishlistId, wishlist.id)).orderBy(asc(wishlistItems.createdAt)) : [];

  return <main className="min-h-screen bg-[#fafaf8] text-slate-900">
    <StorefrontNavbar siteName="Costa" logoUrl=""/>
    <div className="mx-auto max-w-6xl px-5 py-10 sm:py-14">
      <Link href="/" className="inline-flex items-center gap-2 text-xs text-slate-500 transition hover:text-slate-900"><ArrowLeft size={14}/> Kembali ke toko</Link>
      <div className="mt-7 flex items-center gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-50 text-rose-600"><Heart size={19}/></span><div><h1 className="text-2xl font-semibold tracking-tight">My Favorite</h1><p className="mt-1 text-xs text-slate-500">Produk yang kamu simpan untuk dilihat kembali.</p></div></div>
      {items.length ? <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">{items.map((item) => <article key={item.id} className="group overflow-hidden rounded-xl border border-slate-200 bg-white">
        <Link href={"/products/" + item.id} className="block">
          <div className="relative aspect-[4/5] bg-slate-100">{item.imageUrl ? <Image unoptimized src={item.imageUrl} alt={item.imageAlt || item.name} fill sizes="(max-width: 640px) 50vw, 25vw" className="object-cover transition duration-500 group-hover:scale-[1.03]"/> : <div className="flex h-full items-center justify-center text-xs text-slate-400">Costa</div>}</div>
          <div className="p-3"><h2 className="line-clamp-2 text-xs font-semibold text-slate-800">{item.name}</h2><p className="mt-2 text-sm font-semibold">{item.price ? money(item.price, store.defaultCurrency) : "Harga belum tersedia"}</p></div>
        </Link>
        <div className="flex items-center justify-between border-t border-slate-100 px-3 py-2"><Link href={"/products/" + item.id} className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700"><ShoppingBag size={13}/> Lihat produk</Link><RemoveFavoriteButton productId={item.id}/></div>
      </article>)}</div> : <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center"><Heart size={30} className="mx-auto text-slate-300"/><h2 className="mt-4 text-sm font-semibold">Belum ada produk favorit</h2><p className="mt-2 text-xs text-slate-500">Tekan ikon hati pada produk untuk menyimpannya di sini.</p><Link href="/#products" className="mt-5 inline-flex rounded-full bg-slate-950 px-5 py-2.5 text-xs font-semibold text-white">Jelajahi produk</Link></div>}
    </div>
  </main>;
}
