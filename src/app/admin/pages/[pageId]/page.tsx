import { and, asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";

import { db } from "@/db/client";
import { pages, pageSections } from "@/db/schema";
import { requireModulePermission } from "@/lib/auth/authorization";
import PageEditor from "@/components/admin/page-editor";

async function getStoreId() {
  return (await requireModulePermission("pages", "update")).store.id;
}

export default async function EditPage({ params, searchParams }: { params: Promise<{ pageId: string }>; searchParams: Promise<{ error?: string; saved?: string }> }) {
  const [{ pageId }, query, storeId] = await Promise.all([params, searchParams, getStoreId()]);
  const [page] = await db.select().from(pages).where(and(eq(pages.id, pageId), eq(pages.storeId, storeId))).limit(1);
  if (!page) notFound();
  const sections = await db.select().from(pageSections).where(eq(pageSections.pageId, page.id)).orderBy(asc(pageSections.sortOrder));
  const initialBlocks = sections.map((section) => ({
    id: section.id,
    sectionType: section.sectionType as "hero" | "rich_text" | "image_banner" | "product_grid" | "category_grid" | "faq",
    payload: Object.fromEntries(Object.entries(section.payload as Record<string, unknown>).map(([key, value]) => [key, String(value ?? "")])),
    isActive: section.isActive,
  }));
  return <PageEditor pageId={page.id} initialTitle={page.title} initialSlug={page.slug} initialStatus={page.status} initialBlocks={initialBlocks} error={query.error ?? ""} saved={query.saved === "1"}/>;
}
