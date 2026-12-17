import PageEditor from "@/components/admin/page-editor";

export default async function NewPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const params = await searchParams;
  return <PageEditor error={params.error ?? ""}/>;
}
