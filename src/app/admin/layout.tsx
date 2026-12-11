import Link from "next/link";
import {
  BarChart3,
  Boxes,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Package,
  Settings,
  ShoppingBag,
  Users,
} from "lucide-react";
import { SignOutButton } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import {
  AuthorizationError,
  requireStorePermission,
} from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";

const navigation = [
  { label: "Overview", href: "/admin", icon: LayoutDashboard },
  { label: "Products", href: "/admin/products", icon: Package },
  { label: "Categories", href: "/admin/categories", icon: Boxes },
  { label: "Orders", href: "/admin/orders", icon: ShoppingBag },
  { label: "Customers", href: "/admin/customers", icon: Users },
  { label: "Payments", href: "/admin/payments", icon: CreditCard },
  { label: "Analytics", href: "/admin/analytics", icon: BarChart3 },
  { label: "Settings", href: "/admin/settings", icon: Settings },
];

export default async function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const { userId } = await auth();
  let demoSession = null;

  if (userId) {
    try {
      await requireStorePermission("store.read");
    } catch (error) {
      if (error instanceof AuthorizationError && error.statusCode === 403) redirect("/");
      throw error;
    }
  } else {
    demoSession = await getDemoAdminSession();
    if (!demoSession) redirect("/admin-login");
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="border-b border-slate-200 bg-white lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r">
        <div className="flex h-16 items-center gap-3 border-b border-slate-100 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-600 text-sm font-bold text-white">C</div>
          <div>
            <p className="text-sm font-bold tracking-tight text-slate-950">Costa Commerce</p>
            <p className="text-[11px] text-slate-500">Store administration</p>
          </div>
        </div>
        <div className="px-4 py-5">
          <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">Workspace</p>
          <nav className="grid grid-cols-2 gap-1 lg:grid-cols-1">
            {navigation.map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.href} href={item.href}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition hover:bg-sky-50 hover:text-sky-700 ${item.href === "/admin" ? "bg-sky-50 text-sky-700" : "text-slate-600"}`}>
                  <Icon size={18} strokeWidth={1.7} fill="currentColor" />{item.label}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="hidden px-5 pb-5 lg:absolute lg:bottom-0 lg:block lg:w-full">
          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="text-xs font-semibold text-slate-700">Costa Demo Store</p>
            <p className="mt-1 text-[11px] text-slate-500">Single-store workspace</p>
          </div>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-5 backdrop-blur sm:px-8">
          <div>
            <p className="text-sm font-semibold text-slate-900">Store overview</p>
            <p className="hidden text-xs text-slate-500 sm:block">Manage your ecommerce business</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 sm:inline-flex">Store active</span>
            {demoSession ? (
              <form action="/api/admin/demo-logout" method="post">
                <button type="submit" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700">
                  <LogOut size={16} fill="currentColor" /><span className="hidden sm:inline">Logout</span>
                </button>
              </form>
            ) : (
              <SignOutButton redirectUrl="/sign-in">
                <button type="button" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700">
                  <LogOut size={16} /><span className="hidden sm:inline">Logout</span>
                </button>
              </SignOutButton>
            )}
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1440px] p-5 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
