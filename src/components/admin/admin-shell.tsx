"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  Search,
  Crown,
  ArrowRight,
  ChevronRight,
  X,
  Check,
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
  const [pricingOpen, setPricingOpen] = useState(false);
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
      className="admin-theme min-h-screen bg-muted font-sans text-[13px] text-foreground lg:grid"
      style={{ gridTemplateColumns: collapsed ? "76px minmax(0, 1fr)" : "248px minmax(0, 1fr)", "--primary": darkMode ? "#e5e5e5" : settings.primaryColor, "--ring": darkMode ? "#94a3b8" : settings.primaryColor, "--accent": darkMode ? "#303030" : settings.accentColor, "--sidebar-background": darkMode ? "#151515" : settings.sidebarColor } as React.CSSProperties}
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
                  className={`relative flex items-center rounded-xl py-2.5 text-[13px] font-medium transition-colors duration-150 hover:bg-accent hover:text-accent-foreground ${collapsed ? "justify-center px-2" : "gap-3 px-3"} ${active ? `bg-accent text-accent-foreground before:absolute before:left-1 before:top-1/2 before:h-6 before:w-[3px] before:-translate-y-1/2 before:rounded-r-full ${darkMode ? "before:bg-amber-300" : "before:bg-slate-900"}` : "text-muted-foreground"}`}
                >
                  <Icon size={18} strokeWidth={1.9} />
                  {!collapsed && <span>{item.label}</span>}
                </Link>
              );
            })}
          </nav>
        </div>

        {!collapsed && (
          <div className="hidden w-full shrink-0 px-4 pb-5 lg:block">
            <div
              className="group relative w-full overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-[#343434] via-[#1e1e1e] to-[#111111] p-4 text-left shadow-[0_10px_30px_rgba(0,0,0,0.22)]"
            >
              <span className="pointer-events-none absolute -right-8 -top-12 h-28 w-28 rounded-full bg-white/10 blur-2xl transition group-hover:bg-white/15" />
              <span className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/50 to-transparent" />
              <span className="relative flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-xs font-semibold text-white"><Crown size={15} className="text-amber-200" /> Costa Premium</span>
              </span>
              <span className="relative mt-2 block text-[11px] leading-relaxed text-white/65">Unlock more tools and grow your store.</span>
              <button type="button" onClick={() => setPricingOpen(true)} className="relative mt-3 inline-flex h-8 items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-3 text-[11px] font-semibold text-white transition hover:border-white/35 hover:bg-white/15">
                Explore plans <ArrowRight size={13} strokeWidth={2} />
              </button>
            </div>
          </div>
        )}


      </aside>

        {pricingOpen && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
            role="presentation"
            onMouseDown={(event) => { if (event.target === event.currentTarget) setPricingOpen(false); }}
          >
            <section role="dialog" aria-modal="true" aria-labelledby="costa-pricing-title" className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-white/10 bg-[#171717] p-5 text-white shadow-2xl sm:p-8">
              <button type="button" onClick={() => setPricingOpen(false)} aria-label="Close pricing" className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white/70 transition hover:bg-white/10 hover:text-white"><X size={17} /></button>
              <div className="mx-auto max-w-xl text-center">
                <span className="inline-flex items-center gap-2 rounded-full border border-amber-200/20 bg-amber-100/10 px-3 py-1.5 text-[11px] font-semibold tracking-wide text-amber-100"><Crown size={13} /> COSTA MEMBERSHIP</span>
                <h2 id="costa-pricing-title" className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">Choose how you grow</h2>
                <p className="mt-2 text-sm text-white/55">Simple plans for every stage of your store.</p>
              </div>
              <div className="mt-8 grid gap-4 md:grid-cols-2">
                <article className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                  <div className="flex items-center justify-between"><h3 className="text-base font-semibold">Starter</h3><span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-medium text-white/65">Current plan</span></div>
                  <p className="mt-3 text-3xl font-semibold">Free</p>
                  <p className="mt-1 text-xs text-white/50">Everything you need to get started.</p>
                  <ul className="mt-5 space-y-3 text-xs text-white/75">
                    {["Store dashboard","Product and order management","Basic store settings","Standard support"].map((feature) => <li key={feature} className="flex items-center gap-2"><Check size={14} className="text-white/50" />{feature}</li>)}
                  </ul>
                  <button type="button" disabled className="mt-7 h-10 w-full rounded-xl border border-white/10 bg-white/5 text-xs font-semibold text-white/45">Your current plan</button>
                </article>
                <article className="relative overflow-hidden rounded-2xl border border-amber-100/30 bg-gradient-to-b from-[#34302a] to-[#211f1c] p-5 shadow-[0_12px_40px_rgba(0,0,0,0.25)]">
                  <span className="absolute right-0 top-0 rounded-bl-xl bg-amber-100 px-3 py-1.5 text-[10px] font-bold tracking-wide text-[#28231b]">PREMIUM</span>
                  <div className="flex items-center gap-2"><Crown size={17} className="text-amber-100" /><h3 className="text-base font-semibold">Premium</h3></div>
                  <p className="mt-3 text-3xl font-semibold">Coming soon</p>
                  <p className="mt-1 text-xs text-white/55">More control, insights, and room to scale.</p>
                  <ul className="mt-5 space-y-3 text-xs text-white/80">
                    {["Advanced store analytics","More customization options","Marketing and growth tools","Priority support"].map((feature) => <li key={feature} className="flex items-center gap-2"><Check size={14} className="text-amber-100" />{feature}</li>)}
                  </ul>
                  <button type="button" onClick={() => setPricingOpen(false)} className="mt-7 h-10 w-full rounded-xl bg-amber-100 text-xs font-bold text-[#28231b] transition hover:bg-white">Got it</button>
                </article>
              </div>
              <p className="mt-5 text-center text-[11px] text-white/35">Premium plans and pricing details will be announced soon.</p>
            </section>
          </div>
        )}

      <div className="min-w-0">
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

          <div className="relative w-full">
            <Search size={16} strokeWidth={1.8} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              placeholder="Search anything..."
              aria-label="Search admin"
              className="h-10 w-full rounded-full border border-input bg-muted pl-10 pr-14 text-[13px] text-popover-foreground outline-none transition placeholder:text-muted-foreground focus:border-stone-400 focus:bg-background focus:ring-2 focus:ring-stone-200"
            />
            <kbd className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md border border-border bg-background px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">⌘K</kbd>
          </div>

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
