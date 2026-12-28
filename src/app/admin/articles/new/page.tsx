import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { articleCategories } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import ArticleEditor from "@/components/admin/article-editor";

async function getStoreId() {
 return (await requireStorePermission("articles.create")).store.id;
}
export default async function NewArticle({searchParams}:{searchParams:Promise<{error?:string}>}) {
 const [params,storeId]=await Promise.all([searchParams,getStoreId()]);
 const categories = await db.select({ name: articleCategories.name }).from(articleCategories).where(eq(articleCategories.storeId,storeId)).orderBy(articleCategories.name);
 return <ArticleEditor categories={categories.map(category => category.name)} error={params.error??""}/>;
}
