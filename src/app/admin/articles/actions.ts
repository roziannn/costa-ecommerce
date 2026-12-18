"use server";

import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db/client";
import { articles, articleCategories, stores } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";
import { deleteTigrisObject } from "@/lib/storage/tigris";

async function getStore() {
  const { userId } = await auth();
  if (userId) return (await requireStorePermission("products.manage")).store;
  if (!(await getDemoAdminSession())) redirect("/admin-login");
  const [store] = await db.select().from(stores).where(and(eq(stores.slug,"costa-demo"),eq(stores.status,"active"))).limit(1);
  if (!store) throw new Error("Store not found.");
  return store;
}
const schema = z.object({
  title:z.string().trim().min(3).max(220),
  slug:z.string().trim().min(2).max(240).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  category:z.string().trim().min(2).max(100),
  excerpt:z.string().trim().max(500).optional(),
  content:z.string().trim().min(30).max(50000),
  coverImage:z.string().trim().url().optional().or(z.literal("")),
  readTime:z.string().trim().min(2).max(40),
  status:z.enum(["draft","published"]),
});
function extractImageUrls(html: string) {
  return Array.from(html.matchAll(/<img\b[^>]*\bsrc=["']([^"']+)["']/gi), match => match[1]);
}

function getOwnedArticleImageKey(publicUrl: string, storeId: string) {
  const base = process.env.TIGRIS_PUBLIC_BASE_URL?.replace(/\/$/, "");
  if (!base) return null;
  try {
    const url = new URL(publicUrl);
    const baseUrl = new URL(base);
    if (url.origin !== baseUrl.origin) return null;
    const basePath = baseUrl.pathname.replace(/\/$/, "");
    if (!url.pathname.startsWith(basePath + "/")) return null;
    const key = url.pathname.slice(basePath.length + 1).split("/").map(decodeURIComponent).join("/");
    return key.startsWith(`articles/${storeId}/`) ? key : null;
  } catch {
    return null;
  }
}

async function cleanupRemovedArticleImages(oldContent: string, newContent: string, oldCover: string | null, newCover: string | null, storeId: string) {
  const oldUrls = new Set([...extractImageUrls(oldContent), ...(oldCover ? [oldCover] : [])]);
  const newUrls = new Set([...extractImageUrls(newContent), ...(newCover ? [newCover] : [])]);
  const removed = [...oldUrls].filter(url => !newUrls.has(url));
  if (!removed.length) return;

  const otherArticles = await db.select({ content: articles.content, coverImage: articles.coverImage }).from(articles)
    .where(and(eq(articles.storeId, storeId)));
  const stillUsed = new Set(otherArticles.flatMap(item => [
    ...extractImageUrls(item.content || ""),
    ...(item.coverImage ? [item.coverImage] : []),
  ]));

  for (const url of removed) {
    if (stillUsed.has(url)) continue;
    const key = getOwnedArticleImageKey(url, storeId);
    if (!key) continue;
    try {
      await deleteTigrisObject(key);
    } catch (error) {
      console.error("Failed to delete unused article image from Tigris:", error);
    }
  }
}

export async function saveArticle(formData:FormData) {
  const store=await getStore();
  const id=String(formData.get("articleId")??"");
  const parsed=schema.safeParse(Object.fromEntries(["title","slug","category","excerpt","content","coverImage","readTime","status"].map(key=>[key,formData.get(key)??""])));
  if(!parsed.success) redirect(id?"/admin/articles/"+id+"?error=validation":"/admin/articles/new?error=validation");
  const data=parsed.data;
  const existing=id?(await db.select({id:articles.id,content:articles.content,coverImage:articles.coverImage}).from(articles).where(and(eq(articles.id,id),eq(articles.storeId,store.id))).limit(1))[0]:null;
  if(id&&!existing) redirect("/admin/articles?error=notfound");
  try {
    if(existing) {
      await db.update(articles).set({...data,excerpt:data.excerpt||null,coverImage:data.coverImage||null,publishedAt:data.status==="published"?new Date():null,updatedAt:new Date()}).where(and(eq(articles.id,id),eq(articles.storeId,store.id)));
      await cleanupRemovedArticleImages(existing.content, data.content, existing.coverImage, data.coverImage || null, store.id);
    }
    else await db.insert(articles).values({storeId:store.id,...data,excerpt:data.excerpt||null,coverImage:data.coverImage||null,publishedAt:data.status==="published"?new Date():null});
  } catch(error) {
    if(error&&typeof error==="object"&&"digest" in error) throw error;
    if(error&&typeof error==="object"&&"code" in error&&error.code==="23505") redirect(id?"/admin/articles/"+id+"?error=duplicate":"/admin/articles/new?error=duplicate");
    throw error;
  }
  redirect("/admin/articles?saved=1");
}
export async function deleteArticle(formData:FormData) {
  const store=await getStore();const id=String(formData.get("articleId")??"");
  if(!z.string().uuid().safeParse(id).success) redirect("/admin/articles?error=validation");
  await db.delete(articles).where(and(eq(articles.id,id),eq(articles.storeId,store.id)));
  redirect("/admin/articles?deleted=1");
}


const categorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(300).optional(),
});
function categorySlug(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[\\u0300-\\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
export async function saveArticleCategory(input: { id?: string; name: string; description?: string }) {
  const store = await getStore();
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Nama kategori minimal 2 karakter dan maksimal 100 karakter." };
  const slug = categorySlug(parsed.data.name);
  if (!slug) return { ok: false, message: "Nama kategori tidak valid." };
  try {
    if (input.id) {
      const result = await db.update(articleCategories).set({
        name: parsed.data.name, slug, description: parsed.data.description || null, updatedAt: new Date(),
      }).where(and(eq(articleCategories.id, input.id), eq(articleCategories.storeId, store.id))).returning({ id: articleCategories.id });
      if (!result.length) return { ok: false, message: "Kategori tidak ditemukan." };
    } else {
      await db.insert(articleCategories).values({
        storeId: store.id, name: parsed.data.name, slug, description: parsed.data.description || null,
      });
    }
    revalidatePath("/admin/articles");
    return { ok: true, message: input.id ? "Kategori berhasil diperbarui." : "Kategori berhasil ditambahkan." };
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "23505") {
      return { ok: false, message: "Kategori dengan nama tersebut sudah ada." };
    }
    return { ok: false, message: "Gagal menyimpan kategori." };
  }
}
export async function deleteArticleCategory(id: string) {
  const store = await getStore();
  if (!z.string().uuid().safeParse(id).success) return { ok: false, message: "Kategori tidak valid." };
  const used = await db.select({ id: articles.id }).from(articles)
    .where(and(eq(articles.storeId, store.id), eq(articles.category, (await db.select({ name: articleCategories.name }).from(articleCategories).where(and(eq(articleCategories.id,id),eq(articleCategories.storeId,store.id))).limit(1))[0]?.name ?? ""))).limit(1);
  if (used.length) return { ok: false, message: "Kategori masih digunakan artikel. Ubah kategori artikel terlebih dahulu." };
  await db.delete(articleCategories).where(and(eq(articleCategories.id,id),eq(articleCategories.storeId,store.id)));
  revalidatePath("/admin/articles");
  return { ok: true, message: "Kategori berhasil dihapus." };
}
