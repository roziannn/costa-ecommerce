"use server";

import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db/client";
import { articles, stores } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";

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
export async function saveArticle(formData:FormData) {
  const store=await getStore();
  const id=String(formData.get("articleId")??"");
  const parsed=schema.safeParse(Object.fromEntries(["title","slug","category","excerpt","content","coverImage","readTime","status"].map(key=>[key,formData.get(key)??""])));
  if(!parsed.success) redirect(id?"/admin/articles/"+id+"?error=validation":"/admin/articles/new?error=validation");
  const data=parsed.data;
  const existing=id?(await db.select({id:articles.id}).from(articles).where(and(eq(articles.id,id),eq(articles.storeId,store.id))).limit(1))[0]:null;
  if(id&&!existing) redirect("/admin/articles?error=notfound");
  try {
    if(existing) await db.update(articles).set({...data,excerpt:data.excerpt||null,coverImage:data.coverImage||null,publishedAt:data.status==="published"?new Date():null,updatedAt:new Date()}).where(and(eq(articles.id,id),eq(articles.storeId,store.id)));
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
