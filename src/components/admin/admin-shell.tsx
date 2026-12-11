"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  PieChart,
  Boxes,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShoppingBag,
  Users,
} from "lucide-react";
import { SignOutButton } from "@clerk/nextjs";

const navigation = [
  { label: "Overview", href: "/admin", icon: LayoutDashboard },
  { label: "Products", href: "/admin/products", icon: Package },
  { label: "Categories", href: "/admin/categories", icon: Boxes },
  { label: "Orders", href: "/admin/orders", icon: ShoppingBag },
  { label: "Customers", href: "/admin/customers", icon: Users },
  { label: "Payments", href: "/admin/payments", icon: CreditCard },
  { label: "Analytics", href: "/admin/analytics", icon: PieChart },
  { label: "Settings", href: "/admin/settings", icon: Settings },
];

export default function AdminShell({
  children,
  isDemoSession,
}: {
  children: React.ReactNode;
  isDemoSession: boolean;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();

  return (
    <div
      className="min-h-screen bg-slate-50 text-slate-900 lg:grid"
      style={{ gridTemplateColumns: collapsed ? "76px minmax(0, 1fr)" : "248px minmax(0, 1fr)" }}
    >
      <aside className="relative border-b border-slate-200 bg-white lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r">
        <div className={`flex h-16 items-center border-b border-slate-100 ${collapsed ? "justify-center px-2" : "justify-between px-5"}`}>
          {!collapsed && (
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-600 text-sm font-bold text-white">C</div>
              <div>
                <p className="text-sm font-bold tracking-tight text-slate-950">Costa Commerce</p>
                <p className="text-[11px] text-slate-500">Store administration</p>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
          >
            {collapsed ? <PanelLeftOpen size={17} strokeWidth={1.8} /> : <PanelLeftClose size={17} strokeWidth={1.8} />}
          </button>
        </div>

        <div className={`py-5 ${collapsed ? "px-2" : "px-4"}`}>
          <nav className="grid gap-1">
            {navigation.map((item) => {
              const Icon = item.icon;
              const active = item.href === "/admin"
                ? pathname === "/admin"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  className={`relative flex items-center rounded-xl py-2.5 text-[13px] font-semibold transition-colors duration-150 hover:bg-sky-50 hover:text-sky-700 ${collapsed ? "justify-center px-2" : "gap-3 px-3"} ${active ? "bg-[#eef4ff] text-[#2563c7] before:absolute before:-left-4 before:top-1/2 before:h-6 before:w-[3px] before:-translate-y-1/2 before:rounded-r-full before:bg-[#2563c7]" : "text-slate-600"}`}
                >
                  <Icon size={18} strokeWidth={1.9} />
                  {!collapsed && <span>{item.label}</span>}
                </Link>
              );
            })}
          </nav>
        </div>

        {!collapsed && (
          <div className="absolute bottom-0 hidden w-full px-5 pb-5 lg:block">
            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="text-xs font-semibold text-slate-700">Costa Demo Store</p>
              <p className="mt-1 text-[11px] text-slate-500">Single-store workspace</p>
            </div>
          </div>
        )}
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-5 backdrop-blur sm:px-8">
          <div>
            <p className="text-sm font-semibold text-slate-900">Store overview</p>
            <p className="hidden text-xs text-slate-500 sm:block">Manage your ecommerce business</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 sm:inline-flex">Store active</span>
            {isDemoSession ? (
              <form action="/api/admin/demo-logout" method="post">
                <button type="submit" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700">
                  <LogOut size={16} strokeWidth={2} /><span className="hidden sm:inline">Logout</span>
                </button>
              </form>
            ) : (
              <SignOutButton redirectUrl="/sign-in">
                <button type="button" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700">
                  <LogOut size={16} strokeWidth={2} /><span className="hidden sm:inline">Logout</span>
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
