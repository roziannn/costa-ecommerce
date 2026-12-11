import DemoAdminLoginPage from "@/components/auth/demo-admin-login";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; loggedOut?: string }>;
}) {
  const params = await searchParams;
  return <DemoAdminLoginPage error={params.error} loggedOut={params.loggedOut === "1"} />;
}
