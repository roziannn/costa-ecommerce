import PageEditor from "@/components/admin/page-editor";
import { requireModulePermission } from "@/lib/auth/authorization";

export default async function NewPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireModulePermission("pages", "create");
  const params = await searchParams;
  return <PageEditor error={params.error ?? ""}/>;
}
