import Link from "next/link";
import { and, count, desc, eq, gte, lt, sql } from "drizzle-orm";
import { Activity, ArrowDownRight, ArrowUpRight, Eye, Globe2, Monitor, MousePointerClick, Smartphone, Tablet, Users, CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";

import { db } from "@/db/client";
import { analyticsEvents, stores } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";
import { Card } from "@/components/ui/card";
import { normalizeAdminTableCell } from "@/components/admin/admin-data-table";

async function getStore() {
  const { userId } = await auth();
  if (userId) return (await requireStorePermission("store.read")).store;
  if (!(await getDemoAdminSession())) redirect("/admin-login");
  const [store] = await db.select().from(stores).where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  if (!store) throw new Error("Store not found.");
  return store;
}

const number = (value: number) => new Intl.NumberFormat("id-ID").format(value);
const dateInput = (date: Date) => [date.getFullYear(), String(date.getMonth()+1).padStart(2,"0"), String(date.getDate()).padStart(2,"0")].join("-");
const dateLabel = (value: string) => new Intl.DateTimeFormat("id-ID",{day:"2-digit",month:"short"}).format(new Date(value+"T00:00:00"));

function Stat({ label, value, note, icon: Icon }: { label: string; value: string; note: string; icon: React.ElementType }) {
  return <Card className="p-5"><div className="flex items-center justify-between"><p className="text-xs font-medium text-muted-foreground">{label}</p><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-muted text-foreground"><Icon size={17}/></span></div><p className="mt-4 text-2xl font-semibold tracking-tight text-foreground">{value}</p><p className="mt-1 text-[11px] text-muted-foreground">{note}</p></Card>;
}

function Breakdown({ title, rows, empty = "Belum ada data." }: { title: string; rows: { label: string; value: number }[]; empty?: string }) {
  const max = Math.max(...rows.map((row) => row.value), 1);
  const total = rows.reduce((sum,row) => sum + row.value, 0);
  return <Card className="p-5"><h2 className="text-sm font-semibold text-foreground">{title}</h2><div className="mt-5 space-y-4">{rows.length ? rows.map((row) => <div key={row.label} className="space-y-1.5"><div className="flex items-center justify-between gap-3 text-xs"><span className="min-w-0 truncate text-muted-foreground">{row.label}</span><span className="shrink-0 font-semibold tabular-nums text-foreground">{number(row.value)} <span className="font-normal text-muted-foreground">({total ? Math.round(row.value/total*100) : 0}%)</span></span></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-blue-600" style={{width:`${row.value/max*100}%`}}/></div></div>) : <p className="py-5 text-xs text-muted-foreground">{empty}</p>}</div></Card>;
}

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ startDate?: string; endDate?: string; page?: string }> }) {
  const [store, params] = await Promise.all([getStore(), searchParams]);
  const recentPageSize = 12;
  const recentPage = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const validDate = (value?: string) => {
    if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const parsed = new Date(value+"T00:00:00");
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  };
  const today = new Date(); today.setHours(0,0,0,0);
  const defaultStart = new Date(today); defaultStart.setDate(defaultStart.getDate()-29);
  const requestedStart = validDate(params.startDate), requestedEnd = validDate(params.endDate);
  const start = requestedStart && requestedEnd && requestedStart <= requestedEnd ? requestedStart : defaultStart;
  const end = requestedStart && requestedEnd && requestedStart <= requestedEnd ? requestedEnd : today;
  const endExclusive = new Date(end); endExclusive.setDate(endExclusive.getDate()+1);
  const filter = and(eq(analyticsEvents.storeId,store.id),gte(analyticsEvents.createdAt,start),lt(analyticsEvents.createdAt,endExclusive));
  const [summary, daily, pages, sources, devices, browsers, countries, latestCountRows, latest] = await Promise.all([
    db.select({
      views: count(),
      visitors: sql<number>`count(distinct ${analyticsEvents.visitorId})::int`,
      sessions: sql<number>`count(distinct ${analyticsEvents.sessionId})::int`,
    }).from(analyticsEvents).where(filter),
    db.select({ day: sql<string>`to_char(${analyticsEvents.createdAt} at time zone 'Asia/Jakarta','YYYY-MM-DD')`, views: count(), visitors: sql<number>`count(distinct ${analyticsEvents.visitorId})::int` })
      .from(analyticsEvents).where(filter).groupBy(sql`to_char(${analyticsEvents.createdAt} at time zone 'Asia/Jakarta','YYYY-MM-DD')`).orderBy(sql`to_char(${analyticsEvents.createdAt} at time zone 'Asia/Jakarta','YYYY-MM-DD')`),
    db.select({ label: analyticsEvents.pagePath, value: count() }).from(analyticsEvents).where(filter).groupBy(analyticsEvents.pagePath).orderBy(desc(count())).limit(8),
    db.select({ label: sql<string>`coalesce(${analyticsEvents.source},'direct')`, value: count() }).from(analyticsEvents).where(filter).groupBy(analyticsEvents.source).orderBy(desc(count())).limit(8),
    db.select({ label: sql<string>`coalesce(${analyticsEvents.deviceType},'unknown')`, value: count() }).from(analyticsEvents).where(filter).groupBy(analyticsEvents.deviceType).orderBy(desc(count())),
    db.select({ label: sql<string>`coalesce(${analyticsEvents.browser},'unknown')`, value: count() }).from(analyticsEvents).where(filter).groupBy(analyticsEvents.browser).orderBy(desc(count())).limit(8),
    db.select({ label: sql<string>`coalesce(${analyticsEvents.country},'Unknown')`, value: count() }).from(analyticsEvents).where(filter).groupBy(analyticsEvents.country).orderBy(desc(count())).limit(8),
    db.select({ value: count() }).from(analyticsEvents).where(eq(analyticsEvents.storeId, store.id)),
    db.select({ page: analyticsEvents.pagePath, source: analyticsEvents.source, device: analyticsEvents.deviceType, createdAt: analyticsEvents.createdAt })
      .from(analyticsEvents).where(eq(analyticsEvents.storeId,store.id)).orderBy(desc(analyticsEvents.createdAt)).limit(recentPageSize).offset((recentPage - 1) * recentPageSize),
  ]);
  const totals = summary[0] ?? {views:0,visitors:0,sessions:0};
  const recentTotal = Number(latestCountRows[0]?.value ?? 0);
  const recentTotalPages = Math.max(1, Math.ceil(recentTotal / recentPageSize));
  const recentPageHref = (targetPage: number) => {
    const query = new URLSearchParams();
    if (params.startDate) query.set("startDate", params.startDate);
    if (params.endDate) query.set("endDate", params.endDate);
    query.set("page", String(targetPage));
    return "/admin/analytics?" + query.toString();
  };
  const days = Array.from({length:Math.min(60,Math.max(1,Math.floor((end.getTime()-start.getTime())/86400000)+1))},(_,i)=>{const d=new Date(start);d.setDate(start.getDate()+i);return dateInput(d);});
  const dailyMap = new Map(daily.map(row=>[row.day,row]));
  const chart = days.map(day=>({day,views:Number(dailyMap.get(day)?.views ?? 0),visitors:Number(dailyMap.get(day)?.visitors ?? 0)}));
  const maxViews = Math.max(...chart.map(row=>row.views),1);
  const mobile = Number(devices.find(x=>x.label==="mobile")?.value ?? 0);
  const desktop = Number(devices.find(x=>x.label==="desktop")?.value ?? 0);
  const tablet = Number(devices.find(x=>x.label==="tablet")?.value ?? 0);
  const pagesPerSession = totals.sessions ? (totals.views/totals.sessions).toFixed(1) : "0.0";
  const inputStart=dateInput(start), inputEnd=dateInput(end);

  return <div className="space-y-6">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div><h1 className="text-2xl font-semibold tracking-tight text-foreground">Website Analytics</h1><p className="mt-1 text-sm text-muted-foreground">Pantau traffic, perilaku pengunjung, dan performa storefront {store.name}.</p></div>
      <details className="group relative self-start">
        <summary className="flex h-10 cursor-pointer list-none items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-medium text-slate-600 shadow-sm transition hover:bg-slate-50">
          <CalendarDays size={16} className="text-slate-500" />
          <span>{dateLabel(inputStart)} – {dateLabel(inputEnd)}</span>
          <ChevronDown size={15} className="ml-0.5 text-slate-500 transition group-open:rotate-180" />
        </summary>
        <form action="/admin/analytics" method="get" className="absolute right-0 top-12 z-30 w-[min(360px,calc(100vw-2rem))] space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xl">
          <p className="text-sm font-semibold text-slate-900">Pilih rentang tanggal</p>
          <label className="block space-y-1.5 text-xs font-medium text-slate-600">Dari tanggal
            <input type="date" name="startDate" defaultValue={inputStart} max={inputEnd} className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-800 outline-none focus:border-slate-400"/>
          </label>
          <label className="block space-y-1.5 text-xs font-medium text-slate-600">Sampai tanggal
            <input type="date" name="endDate" defaultValue={inputEnd} min={inputStart} className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-800 outline-none focus:border-slate-400"/>
          </label>
          <div className="flex justify-end gap-2 pt-1">
            <Link href="/admin/analytics" className="inline-flex h-10 items-center rounded-xl border border-slate-200 px-4 text-xs font-medium text-slate-600 transition hover:bg-slate-50">Reset</Link>
            <button type="submit" className="h-9 rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition hover:opacity-90">Terapkan</button>
          </div>
        </form>
      </details>
    </div>

    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Stat label="Page views" value={number(totals.views)} note="Total halaman dibuka" icon={Eye}/>
      <Stat label="Unique visitors" value={number(totals.visitors)} note="Pengunjung unik berdasarkan browser" icon={Users}/>
      <Stat label="Sessions" value={number(totals.sessions)} note="Sesi kunjungan" icon={Activity}/>
      <Stat label="Pages / session" value={pagesPerSession} note="Rata-rata halaman per sesi" icon={MousePointerClick}/>
    </div>

    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-sm font-semibold">Traffic overview</h2><p className="mt-1 text-[11px] text-muted-foreground">Page views per hari · {dateLabel(inputStart)} – {dateLabel(inputEnd)}</p></div><span className="rounded-full bg-muted px-3 py-1.5 text-[10px] text-muted-foreground">{chart.length} hari</span></div>
      <div className="mt-6 flex h-52 items-end gap-1.5 sm:gap-2">{chart.map(row=><div key={row.day} title={`${row.day}: ${row.views} views · ${row.visitors} visitors`} className="group flex h-full min-w-0 flex-1 flex-col justify-end"><div className="mb-1 text-center text-[9px] text-muted-foreground opacity-0 group-hover:opacity-100">{row.views}</div><div className="w-full rounded-t-md bg-blue-600/85 transition-colors group-hover:bg-blue-700" style={{height:`${Math.max(row.views/maxViews*100,row.views?3:0)}%`}}/><span className="mt-2 truncate text-center text-[9px] text-muted-foreground">{chart.length<=14?dateLabel(row.day):new Date(row.day+"T00:00:00").getDate()%5===0?new Date(row.day+"T00:00:00").getDate():""}</span></div>)}</div>
      <div className="mt-4 flex items-center gap-2 text-[10px] text-muted-foreground"><span className="h-2 w-2 rounded-sm bg-blue-600"/> Page views <span className="ml-auto">Rata-rata {(totals.views/Math.max(chart.length,1)).toFixed(1)} views / hari</span></div>
    </Card>

    <div className="grid gap-4 xl:grid-cols-2">
      <Breakdown title="Top pages" rows={pages.map(x=>({label:x.label,value:Number(x.value)}))} empty="Belum ada halaman yang dikunjungi."/>
      <Breakdown title="Traffic sources" rows={sources.map(x=>({label:x.label==="direct"?"Direct / bookmark":x.label,value:Number(x.value)}))} empty="Sumber traffic akan muncul setelah kunjungan tercatat."/>
    </div>
    <div className="grid gap-4 lg:grid-cols-3">
      <Breakdown title="Devices" rows={devices.map(x=>({label:x.label==="mobile"?"Mobile":x.label==="desktop"?"Desktop":x.label==="tablet"?"Tablet":"Unknown",value:Number(x.value)}))}/>
      <Breakdown title="Browsers" rows={browsers.map(x=>({label:x.label,value:Number(x.value)}))}/>
      <Breakdown title="Countries" rows={countries.map(x=>({label:x.label,value:Number(x.value)}))} empty="Informasi negara belum tersedia."/>
    </div>
    <Card className="overflow-hidden">
      <div className="border-b border-border p-5"><h2 className="text-sm font-semibold">Recent visits</h2><p className="mt-1 text-[11px] text-muted-foreground">Riwayat page views terbaru yang tercatat.</p></div>
      {latest.length ? <><div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-xs"><thead className="bg-muted/50 text-[10px] uppercase tracking-wide text-muted-foreground"><tr><th className="px-5 py-3 font-medium">Page</th><th className="px-5 py-3 font-medium">Source</th><th className="px-5 py-3 font-medium">Device</th><th className="px-5 py-3 font-medium">Time</th></tr></thead><tbody className="divide-y divide-border">{latest.map((visit,i)=><tr key={i}><td className="max-w-[280px] truncate px-5 py-3 font-medium text-foreground">{normalizeAdminTableCell(visit.page)}</td><td className="px-5 py-3 text-muted-foreground">{normalizeAdminTableCell(visit.source)}</td><td className="px-5 py-3 capitalize text-muted-foreground">{normalizeAdminTableCell(visit.device)}</td><td className="whitespace-nowrap px-5 py-3 text-muted-foreground">{new Intl.DateTimeFormat("id-ID",{dateStyle:"medium",timeStyle:"short"}).format(visit.createdAt)}</td></tr>)}</tbody></table></div><div className="flex flex-col gap-3 border-t border-border px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"><span className="text-xs text-muted-foreground">Menampilkan {(recentPage - 1) * recentPageSize + 1}–{Math.min(recentPage * recentPageSize, recentTotal)} dari {recentTotal} kunjungan</span><div className="flex items-center justify-end gap-2"><Link href={recentPageHref(Math.max(1, recentPage - 1))} aria-disabled={recentPage === 1} tabIndex={recentPage === 1 ? -1 : 0} aria-label="Previous page" title="Previous page" className={"inline-flex h-8 w-8 items-center justify-center rounded-md border border-input bg-background text-foreground shadow-sm transition-colors hover:bg-muted " + (recentPage === 1 ? "pointer-events-none opacity-40" : "")}><ChevronLeft size={16}/></Link><span className="min-w-12 text-center text-xs tabular-nums text-muted-foreground">{recentPage} / {recentTotalPages}</span><Link href={recentPageHref(Math.min(recentTotalPages, recentPage + 1))} aria-disabled={recentPage === recentTotalPages} tabIndex={recentPage === recentTotalPages ? -1 : 0} aria-label="Next page" title="Next page" className={"inline-flex h-8 w-8 items-center justify-center rounded-md border border-input bg-background text-foreground shadow-sm transition-colors hover:bg-muted " + (recentPage === recentTotalPages ? "pointer-events-none opacity-40" : "")}><ChevronRight size={16}/></Link></div></div></> : <div className="p-10 text-center"><Globe2 size={26} className="mx-auto text-muted-foreground"/><p className="mt-3 text-sm font-medium">Belum ada data kunjungan</p><p className="mt-1 text-xs text-muted-foreground">Setelah migration dijalankan, kunjungan storefront akan mulai tercatat di sini.</p></div>}
    </Card>
    <p className="text-[11px] text-muted-foreground">Analytics mencatat page views storefront. Data historis sebelum tracking aktif tidak dapat dipulihkan. Visitor ID disimpan sebagai identifier acak di browser; alamat IP tidak disimpan.</p>
  </div>;
}
