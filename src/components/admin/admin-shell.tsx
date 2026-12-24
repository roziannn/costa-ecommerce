"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  Search,
  Sun,
  Moon,
  Bell,
  UserRound,
  LayoutDashboard,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShoppingBag,
  House, Package, Tags, ShoppingCart, Users, CreditCard, ChartNoAxesCombined, Truck, Warehouse, FileText, TicketPercent, Store, Megaphone, Image, Mail, CalendarDays, ClipboardList, ChartPie, BookOpen, CircleHelp,
} from "lucide-react";
import { SignOutButton } from "@clerk/nextjs";

export default function AdminShell({
  children,
  isDemoSession,
  settings,
}: {
  children: React.ReactNode;
  isDemoSession: boolean;
  settings: { siteName: string; logoUrl: string; darkLogoUrl: string; primaryColor: string; sidebarColor: string; accentColor: string; menuItems: { id: string; label: string; href: string; icon?: string }[] };
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const pathname = usePathname();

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
      className="admin-theme min-h-screen bg-muted font-sans text-[13px] text-foreground lg:grid"
      style={{ gridTemplateColumns: collapsed ? "76px minmax(0, 1fr)" : "248px minmax(0, 1fr)", "--primary": settings.primaryColor, "--ring": darkMode ? "#94a3b8" : settings.primaryColor, "--accent": darkMode ? "#303030" : settings.accentColor, "--sidebar-background": darkMode ? "#151515" : settings.sidebarColor } as React.CSSProperties}
    >
      <aside className="relative border-b border-border bg-[var(--sidebar-background)] lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r">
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

        <div className={`py-5 ${collapsed ? "px-2" : "px-4"}`}>
          <nav className="grid gap-1">
            {settings.menuItems.map((item) => {
              const iconMap: Record<string, React.ComponentType<{ size?: number; strokeWidth?: number }>> = { LayoutDashboard, House, Package, Tags, ShoppingCart, Users, CreditCard, ChartNoAxesCombined, Settings, Truck, Warehouse, FileText, TicketPercent, Store, Megaphone, Image, Mail, CalendarDays, ClipboardList, ChartPie, BookOpen, CircleHelp };
              const Icon = iconMap[item.icon || "LayoutDashboard"] ?? LayoutDashboard;
              const active = item.href === "/admin"
                ? pathname === "/admin"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  className={`relative flex items-center rounded-xl py-2.5 text-[13px] font-medium transition-colors duration-150 hover:bg-accent hover:text-accent-foreground ${collapsed ? "justify-center px-2" : "gap-3 px-3"} ${active ? "bg-accent text-accent-foreground before:absolute before:left-1 before:top-1/2 before:h-6 before:w-[3px] before:-translate-y-1/2 before:rounded-r-full before:bg-slate-900" : "text-muted-foreground"}`}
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
            <div className="rounded-2xl bg-muted p-4">
              <p className="text-xs font-semibold text-popover-foreground">Costa Demo Store</p>
              <p className="mt-1 text-[11px] text-muted-foreground">Single-store workspace</p>
            </div>
          </div>
        )}
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-border bg-card/95 px-5 backdrop-blur sm:px-8">
          <div className="relative w-full max-w-[280px]">
            <Search size={16} strokeWidth={1.8} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              placeholder="Search anything..."
              aria-label="Search admin"
              className="h-10 w-full rounded-full border border-input bg-muted pl-10 pr-14 text-[13px] text-popover-foreground outline-none transition placeholder:text-slate-400 focus:border-stone-400 focus:bg-background focus:ring-2 focus:ring-stone-200"
            />
            <kbd className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md border border-border bg-background px-1.5 py-0.5 text-[11px] font-medium text-slate-400">⌘K</kbd>
          </div>

          <div className="flex items-center gap-2.5">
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
                <div className="absolute right-0 top-12 z-40 w-44 rounded-xl border border-border bg-popover p-2 shadow-lg">
                  <p className="px-3 py-2 text-xs font-semibold text-popover-foreground">Account</p>
                  {isDemoSession ? (
                    <form action="/api/admin/demo-logout" method="post">
                      <button type="submit" className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-destructive hover:bg-accent">
                        <LogOut size={15} /> Logout
                      </button>
                    </form>
                  ) : (
                    <SignOutButton redirectUrl="/sign-in">
                      <button type="button" className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-destructive hover:bg-accent">
                        <LogOut size={15} /> Logout
                      </button>
                    </SignOutButton>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1440px] p-5 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
