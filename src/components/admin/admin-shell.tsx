"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  ChevronRight,
  X,
  Sun,
  Moon,
  Bell,
  UserRound,
  LayoutDashboard,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Database,
  ShoppingBag,
  House, Package, Tags, ShoppingCart, Users, CreditCard, ChartNoAxesCombined, Truck, Warehouse, FileText, TicketPercent, Store, Megaphone, Image, Mail, CalendarDays, ClipboardList, ChartPie, BookOpen, CircleHelp,
} from "lucide-react";
import { SignOutButton } from "@clerk/nextjs";
import AdminGlobalSearch from "@/components/admin/admin-global-search";

export default function AdminShell({
  children,
  isDemoSession,
  settings,
  access,
  accountProfile,
}: {
  children: React.ReactNode;
  isDemoSession: boolean;
  settings: { siteName: string; logoUrl: string; darkLogoUrl: string; primaryColor: string; sidebarColor: string; accentColor: string; menuItems: { id: string; label: string; href: string; icon?: string }[] };
  access: { user: { id: string; email: string | null; fullName: string | null } | null; sidebar: { id: string; label: string; href: string; icon: string }[]; permissions: { code: string; module: string }[] };
  accountProfile: { fullName: string; email: string; joinedAt: Date | null } | null;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const pathname = usePathname();
  const breadcrumbItems = (() => {
    const segments = pathname.split("/").filter(Boolean).slice(1);
    const items = [{ label: "Overview", href: "/admin" }];
    let href = "/admin";
    for (const segment of segments) {
      href += `/${segment}`;
      const menuItem = settings.menuItems.find((item) => item.href === href);
      const isRecordId = /^[0-9a-f-]{16,}$/i.test(segment) || /^\\d+$/.test(segment);
      const label = menuItem?.label ?? (isRecordId ? "Details" : segment.replace(/[-_]/g, " ").replace(/\\b\\w/g, (char) => char.toUpperCase()));
      items.push({ label, href });
    }
    return items;
  })();

  useEffect(() => {
    setDarkMode(document.documentElement.classList.contains("dark"));
  }, []);

  const toggleTheme = () => {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    window.localStorage.setItem("costa-theme", next ? "dark" : "light");
    setDarkMode(next);
  };

  return (
    <div
      className="admin-theme admin-shell-layout min-h-screen bg-muted font-sans text-[13px] text-foreground"
      style={{ "--admin-sidebar-width": collapsed ? "76px" : "248px", "--primary": darkMode ? "#e5e5e5" : settings.primaryColor, "--ring": darkMode ? "#94a3b8" : settings.primaryColor, "--accent": darkMode ? "#303030" : settings.accentColor, "--sidebar-background": darkMode ? "#151515" : settings.sidebarColor } as React.CSSProperties}
    >
      <aside className="relative border-b border-border bg-[var(--sidebar-background)] lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:overflow-hidden lg:border-b-0 lg:border-r">
        <div className={`flex h-[72px] items-center border-b border-border ${collapsed ? "justify-center px-2" : "justify-between px-5"}`}>
          {!collapsed && (
            <div className="flex min-w-0 flex-1 items-center">
              {(darkMode ? settings.darkLogoUrl || settings.logoUrl : settings.logoUrl) ? (
                <img src={darkMode ? settings.darkLogoUrl || settings.logoUrl : settings.logoUrl} alt={settings.siteName} className="block h-auto max-h-14 w-full max-w-[205px] object-contain object-left" />
              ) : (
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-muted text-foreground"><ShoppingBag size={19} strokeWidth={1.9} /></div>
                  <div>
                    <p className="text-sm font-bold tracking-tight text-foreground">{settings.siteName}</p>
                    <p className="text-[11px] text-muted-foreground">Store administration</p>
                  </div>
                </div>
              )}
            </div>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            {collapsed ? <PanelLeftOpen size={17} strokeWidth={1.8} /> : <PanelLeftClose size={17} strokeWidth={1.8} />}
          </button>
        </div>

        <div className={`py-5 lg:min-h-0 lg:flex-1 lg:overflow-y-auto ${collapsed ? "px-2" : "px-4"}`}>
          <nav className="grid gap-1">
            {settings.menuItems.map((item) => {
              const iconMap: Record<string, React.ComponentType<{ size?: number; strokeWidth?: number }>> = { LayoutDashboard, House, Package, Tags, ShoppingCart, Users, CreditCard, ChartNoAxesCombined, Settings, Database, Truck, Warehouse, FileText, TicketPercent, Store, Megaphone, Image, Mail, CalendarDays, ClipboardList, ChartPie, BookOpen, CircleHelp };
              const Icon = iconMap[item.icon || "LayoutDashboard"] ?? LayoutDashboard;
              const active = item.href === "/admin"
                ? pathname === "/admin"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  className={`relative flex items-center rounded-xl py-2.5 text-[13px] font-medium transition-colors duration-150 hover:bg-accent hover:text-accent-foreground ${collapsed ? "justify-center px-2" : "gap-3 px-3"} ${active ? `bg-accent text-accent-foreground before:absolute before:left-1 before:top-1/2 before:h-6 before:w-[3px] before:-translate-y-1/2 before:rounded-r-full ${darkMode ? "before:bg-amber-300" : "before:bg-slate-900"}` : "text-muted-foreground"}`}
                >
                  <Icon size={18} strokeWidth={1.9} />
                  {!collapsed && <span>{item.label}</span>}
                </Link>
              );
            })}
          </nav>
        </div>


      </aside>



      <div className="admin-shell-main min-w-0">
        <header className="sticky top-0 z-30 grid h-[72px] grid-cols-[minmax(0,1fr)_minmax(220px,400px)_minmax(0,1fr)] items-center gap-4 border-b border-border bg-card/95 px-5 backdrop-blur sm:px-8">
          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1 overflow-hidden text-[12px]">
            {breadcrumbItems.map((item, index) => {
              const current = index === breadcrumbItems.length - 1;
              return (
                <span key={item.href} className="flex min-w-0 shrink-0 items-center gap-1">
                  {index > 0 && <ChevronRight size={13} className="shrink-0 text-muted-foreground/60" />}
                  {current ? (
                    <span aria-current="page" className="truncate font-semibold text-foreground">{item.label}</span>
                  ) : (
                    <Link href={item.href} className="truncate text-muted-foreground transition-colors hover:text-foreground">{item.label}</Link>
                  )}
                </span>
              );
            })}
          </nav>

          <AdminGlobalSearch />

          <div className="flex items-center justify-end gap-2.5">
            <button type="button" onClick={toggleTheme} aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"} title={darkMode ? "Light mode" : "Dark mode"} className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors duration-200 hover:bg-accent hover:text-accent-foreground">
              {darkMode ? <Sun size={17} strokeWidth={1.8} /> : <Moon size={17} strokeWidth={1.8} />}
            </button>
            <Link href="/admin/notifications" aria-label="Notifications" title="Notifications" aria-current={pathname === "/admin/notifications" ? "page" : undefined} className={`relative flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background transition-colors hover:bg-accent hover:text-accent-foreground ${pathname === "/admin/notifications" ? "text-foreground ring-2 ring-ring/20" : "text-muted-foreground"}`}>
              <Bell size={17} strokeWidth={1.8} />
            </Link>
            <div className="relative ml-1">
              <button
                type="button"
                aria-label="Open profile menu"
                aria-expanded={profileOpen}
                onClick={() => setProfileOpen((value) => !value)}
                className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-border bg-muted text-foreground transition-colors hover:bg-accent"
              >
                <UserRound size={21} strokeWidth={1.8} />
              </button>
              {profileOpen && (
                <div className="absolute right-0 top-12 z-40 w-64 rounded-xl border border-border bg-popover p-3 shadow-lg">
                  <p className="px-2 pb-2 text-xs font-semibold text-popover-foreground">Account</p>
                  <div className="space-y-2 border-b border-border px-2 pb-3">
                    <div>
                      <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Nama</p>
                      <p className="mt-0.5 truncate text-xs font-semibold text-popover-foreground">{accountProfile?.fullName || "—"}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Email</p>
                      <p className="mt-0.5 break-all text-xs text-popover-foreground">{accountProfile?.email || "—"}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Join date</p>
                      <p className="mt-0.5 text-xs text-popover-foreground">
                        {accountProfile?.joinedAt
                          ? new Date(accountProfile.joinedAt).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" })
                          : "—"}
                      </p>
                    </div>
                  </div>
                  {isDemoSession ? (
                    <form action="/api/admin/demo-logout" method="post">
                      <button type="submit" className="mt-2 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-destructive hover:bg-accent">
                        <LogOut size={15} /> Logout
                      </button>
                    </form>
                  ) : (
                    <SignOutButton redirectUrl="/sign-in">
                      <button type="button" className="mt-2 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-destructive hover:bg-accent">
                        <LogOut size={15} /> Logout
                      </button>
                    </SignOutButton>
                  )}
                </div>
              )} )}
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1440px] p-5 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
