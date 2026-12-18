import ArticleEditor from "@/components/admin/article-editor";
export default async function NewArticle({searchParams}:{searchParams:Promise<{error?:string}>}) {
 const params=await searchParams;
 return <ArticleEditor error={params.error??""}/>;
}
