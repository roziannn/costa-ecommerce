import { and, count, desc, eq, ilike, or } from "drizzle-orm";
import { Search } from "lucide-react";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";

import { db } from "@/db/client";
import { roles, stores, userRoles, users } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";
import AdminDataTable, { type AdminTableColumn } from "@/components/admin/admin-data-table";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

type SearchParams = Promise<{ q?: string; page?: string }>;
type CustomerRow = {
  id: string;
  fullName: string | null;
  email: string;
  status: string;
  createdAt: Date;
  lastActiveAt: Date | null;
};

async function getStore() {
  // Prefer the native Costa admin session so an unrelated Clerk session
  // cannot override a valid admin login.
  if (await getDemoAdminSession()) {
    const [store] = await db.select({ id: stores.id }).from(stores)
      .where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
    if (!store) throw new Error("Store not found.");
    return store;
  }

  const { userId } = await auth();
  if (userId) return (await requireStorePermission("products.read")).store;

  redirect("/admin-login");
}

export default async function CustomersPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const store = await getStore();
  const query = params.q?.trim() ?? "";
  const pageSize = 10;
  const requestedPage = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const filters = [
    eq(userRoles.storeId, store.id),
    eq(roles.code, "customer"),
  ];
  if (query) filters.push(or(ilike(users.fullName, `%${query}%`), ilike(users.email, `%${query}%`))!);

  const [totalResult] = await Promise.all([
    db.select({ value: count() }).from(users)
      .innerJoin(userRoles, eq(userRoles.userId, users.id))
      .innerJoin(roles, eq(roles.id, userRoles.roleId))
      .where(and(...filters)),
  ]);
  const totalCount = totalResult[0]?.value ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const currentPage = Math.min(requestedPage, totalPages);

  const rows = await db.select({
    id: users.id,
    fullName: users.fullName,
    email: users.email,
    status: users.status,
    createdAt: users.createdAt,
    lastActiveAt: users.lastLoginAt,
  }).from(users)
    .innerJoin(userRoles, eq(userRoles.userId, users.id))
    .innerJoin(roles, eq(roles.id, userRoles.roleId))
    .where(and(...filters))
    .orderBy(desc(users.lastLoginAt), desc(users.createdAt))
    .limit(pageSize)
    .offset((currentPage - 1) * pageSize);

  const formatDate = (value: Date | null) => value
    ? new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(value)
    : "Never";

  const columns: AdminTableColumn<CustomerRow>[] = [
    { key: "customer", header: "Customer", render: (row) => <span className="font-medium text-foreground">{row.fullName || "Unnamed customer"}</span> },
    { key: "email", header: "Email", cellClassName: "whitespace-nowrap text-xs text-muted-foreground", render: (row) => row.email },
    { key: "status", header: "Status", render: (row) => <Badge variant={row.status === "active" ? "success" : "secondary"} className="min-w-[66px] justify-center">{row.status === "active" ? "Active" : "Inactive"}</Badge> },
    { key: "registered", header: "Registered date", cellClassName: "whitespace-nowrap px-4 py-4 text-xs text-muted-foreground", render: (row) => formatDate(row.createdAt) },
    { key: "lastActive", header: "Last active", cellClassName: "whitespace-nowrap px-4 py-4 text-xs text-muted-foreground", render: (row) => formatDate(row.lastActiveAt) },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">Customers</h1>
      </div>
      <AdminDataTable
        rows={rows as CustomerRow[]}
        columns={columns}
        page={currentPage}
        totalPages={totalPages}
        totalCount={totalCount}
        basePath="/admin/customers"
        query={query}
        minWidth="900px"
        emptyTitle={query ? "No matching customers" : "No registered customers yet"}
        emptyDescription="Customer accounts that register in the store will appear here."
        toolbar={<form action="/admin/customers" method="get" className="flex w-full items-center"><div className="relative w-full sm:w-[330px]"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"/><Input aria-label="Search customers" name="q" defaultValue={query} placeholder="Search customers..." className="h-9 w-full rounded-md border border-border bg-card pl-9 pr-3 text-[11px] text-foreground outline-none placeholder:text-muted-foreground focus:border-stone-400 focus:ring-2 focus:ring-stone-100"/></div></form>}
      />
    </div>
  );
}
