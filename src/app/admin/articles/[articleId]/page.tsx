import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db/client";
import { articles, articleCategories } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import ArticleEditor from "@/components/admin/article-editor";

async function getStoreId() {
  return (await requireStorePermission("articles.update")).store.id;
}
export default async function EditArticle({params,searchParams}:{params:Promise<{articleId:string}>;searchParams:Promise<{error?:string}>}) {
 const [{articleId},query,storeId]=await Promise.all([params,searchParams,getStoreId()]);
 const [article]=await db.select().from(articles).where(and(eq(articles.id,articleId),eq(articles.storeId,storeId))).limit(1);
 if(!article)notFound();
 const categories = await db.select({ name: articleCategories.name }).from(articleCategories).where(eq(articleCategories.storeId,storeId)).orderBy(articleCategories.name);
 return <ArticleEditor article={article} categories={categories.map(category => category.name)} error={query.error??""}/>;
}
