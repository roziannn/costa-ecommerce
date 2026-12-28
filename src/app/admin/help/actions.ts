"use server";

import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db/client";
import { helpFaqs, stores } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";


const faqSchema = z.object({
  category: z.string().trim().min(1, "Kategori wajib diisi.").max(120),
  question: z.string().trim().min(1, "Pertanyaan wajib diisi.").max(500),
  answer: z.string().trim().min(1, "Jawaban wajib diisi.").max(10000),
  sortOrder: z.coerce.number().int().min(0).max(100000),
  isActive: z.boolean(),
});

export async function saveHelpFaq(formData: FormData) {
  const rawId = formData.get("faqId");
  const store = (await requireStorePermission(typeof rawId === "string" && rawId.trim() ? "articles.update" : "articles.create")).store;
  const id = typeof rawId === "string" ? rawId.trim() : "";
  const parsed = faqSchema.safeParse({
    category: formData.get("category"),
    question: formData.get("question"),
    answer: formData.get("answer"),
    sortOrder: formData.get("sortOrder") || "0",
    isActive: formData.get("isActive") === "on",
  });

  if (!parsed.success) redirect("/admin/help?error=validation");

  if (id) {
    if (!z.string().uuid().safeParse(id).success) redirect("/admin/help?error=validation");
    const result = await db.update(helpFaqs)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(and(eq(helpFaqs.id, id), eq(helpFaqs.storeId, store.id)))
      .returning({ id: helpFaqs.id });
    if (!result.length) redirect("/admin/help?error=notfound");
  } else {
    await db.insert(helpFaqs).values({ storeId: store.id, ...parsed.data });
  }

  revalidatePath("/help");
  revalidatePath("/admin/help");
  redirect("/admin/help?saved=1");
}

export async function deleteHelpFaq(formData: FormData) {
  const store = (await requireStorePermission("articles.delete")).store;
  const rawId = formData.get("faqId");
  const id = typeof rawId === "string" ? rawId.trim() : "";
  if (!z.string().uuid().safeParse(id).success) redirect("/admin/help?error=validation");
  await db.delete(helpFaqs).where(and(eq(helpFaqs.id, id), eq(helpFaqs.storeId, store.id)));
  revalidatePath("/help");
  revalidatePath("/admin/help");
  redirect("/admin/help?deleted=1");
}
