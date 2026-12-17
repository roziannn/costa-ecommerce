"use server";

import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";

import { db } from "@/db/client";
import { pages, pageSections, stores } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";

async function getPagesStore() {
  const { userId } = await auth();
  if (userId) return (await requireStorePermission("products.manage")).store;
  if (!(await getDemoAdminSession())) redirect("/admin-login");
  const [store] = await db.select({ id: stores.id }).from(stores)
    .where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  if (!store) throw new Error("Store not found.");
  return store;
}

const blockSchema = z.object({
  id: z.string().uuid(),
  sectionType: z.enum(["hero", "rich_text", "image_banner", "product_grid", "category_grid", "faq"]),
  payload: z.record(z.string(), z.unknown()),
  isActive: z.boolean(),
});

const pageSchema = z.object({
  title: z.string().trim().min(2).max(180),
  slug: z.string().trim().min(1).max(200).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  status: z.enum(["draft", "published"]),
  sections: z.array(blockSchema).max(40),
});

export async function savePage(formData: FormData) {
  const store = await getPagesStore();
  const pageId = String(formData.get("pageId") ?? "");
  const parsedSections = (() => {
    try { return JSON.parse(String(formData.get("sections") ?? "[]")); }
    catch { return null; }
  })();
  const parsed = pageSchema.safeParse({
    title: formData.get("title"),
    slug: formData.get("slug"),
    status: formData.get("status"),
    sections: parsedSections,
  });
  if (!parsed.success) redirect(pageId ? `/admin/pages/${pageId}?error=validation` : "/admin/pages/new?error=validation");

  const { title, slug, status, sections } = parsed.data;
  const existing = pageId
    ? (await db.select({ id: pages.id }).from(pages).where(and(eq(pages.id, pageId), eq(pages.storeId, store.id))).limit(1))[0]
    : null;
  if (pageId && !existing) redirect("/admin/pages?error=notfound");

  try {
    const savedId = await db.transaction(async (tx) => {
      let id = pageId;
      if (existing) {
        await tx.update(pages).set({ title, slug, status, publishedAt: status === "published" ? new Date() : null, updatedAt: new Date() })
          .where(and(eq(pages.id, pageId), eq(pages.storeId, store.id)));
        await tx.delete(pageSections).where(eq(pageSections.pageId, pageId));
      } else {
        const [created] = await tx.insert(pages).values({
          storeId: store.id, title, slug, status, publishedAt: status === "published" ? new Date() : null,
        }).returning({ id: pages.id });
        id = created.id;
      }
      if (sections.length) {
        await tx.insert(pageSections).values(sections.map((section, index) => ({
          pageId: id,
          sectionType: section.sectionType,
          payload: section.payload,
          sortOrder: String(index + 1),
          isActive: section.isActive,
        })));
      }
      return id;
    });
    redirect(`/admin/pages/${savedId}?saved=1`);
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error) throw error;
    if (error && typeof error === "object" && "code" in error && error.code === "23505") {
      redirect(pageId ? `/admin/pages/${pageId}?error=duplicate` : "/admin/pages/new?error=duplicate");
    }
    throw error;
  }
}

export async function deletePage(formData: FormData) {
  const store = await getPagesStore();
  const pageId = String(formData.get("pageId") ?? "");
  if (!z.string().uuid().safeParse(pageId).success) redirect("/admin/pages?error=validation");
  await db.delete(pages).where(and(eq(pages.id, pageId), eq(pages.storeId, store.id)));
  redirect("/admin/pages?deleted=1");
}
