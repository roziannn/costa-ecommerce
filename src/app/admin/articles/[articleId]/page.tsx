import { and, eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/db/client";
import { articles, articleCategories, stores } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";
import ArticleEditor from "@/components/admin/article-editor";

async function getStoreId() {
 const {userId}=await auth();
 if(userId)return (await requireStorePermission("products.read")).store.id;
 if(!(await getDemoAdminSession()))redirect("/admin-login");
 const [store]=await db.select({id:stores.id}).from(stores).where(and(eq(stores.slug,"costa-demo"),eq(stores.status,"active"))).limit(1);
 if(!store)throw new Error("Store not found.");
 return store.id;
}
export default async function EditArticle({params,searchParams}:{params:Promise<{articleId:string}>;searchParams:Promise<{error?:string}>}) {
 const [{articleId},query,storeId]=await Promise.all([params,searchParams,getStoreId()]);
 const [article]=await db.select().from(articles).where(and(eq(articles.id,articleId),eq(articles.storeId,storeId))).limit(1);
 if(!article)notFound();
 const categories = await db.select({ name: articleCategories.name }).from(articleCategories).where(eq(articleCategories.storeId,storeId)).orderBy(articleCategories.name);
 return <ArticleEditor article={article} categories={categories.map(category => category.name)} error={query.error??""}/>;
}
