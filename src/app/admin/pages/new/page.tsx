import PageEditor from "@/components/admin/page-editor";
import { requireStorePermission } from "@/lib/auth/authorization";

export default async function NewPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireStorePermission("cms.manage");
  const params = await searchParams;
  return <PageEditor error={params.error ?? ""}/>;
}
