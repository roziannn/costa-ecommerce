import { and, eq } from "drizzle-orm";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/db/client";
import { articleCategories, stores } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";
import ArticleEditor from "@/components/admin/article-editor";

async function getStoreId() {
 const { userId } = await auth();
 if (userId) return (await requireStorePermission("products.read")).store.id;
 if (!(await getDemoAdminSession())) redirect("/admin-login");
 const [store] = await db.select({ id: stores.id }).from(stores).where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
 if (!store) throw new Error("Store not found.");
 return store.id;
}
export default async function NewArticle({searchParams}:{searchParams:Promise<{error?:string}>}) {
 const [params,storeId]=await Promise.all([searchParams,getStoreId()]);
 const categories = await db.select({ name: articleCategories.name }).from(articleCategories).where(eq(articleCategories.storeId,storeId)).orderBy(articleCategories.name);
 return <ArticleEditor categories={categories.map(category => category.name)} error={params.error??""}/>;
}
