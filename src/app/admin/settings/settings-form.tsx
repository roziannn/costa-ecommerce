"use client";

import { saveAdminSettings } from "./actions";

type Settings = {
  siteName: string;
  logoUrl: string;
  primaryColor: string;
  sidebarColor: string;
  accentColor: string;
  menuLabels: Record<string, string>;
};

const menuFields = [
  ["menuOverview", "overview", "Overview"],
  ["menuProducts", "products", "Products"],
  ["menuCategories", "categories", "Categories"],
  ["menuOrders", "orders", "Orders"],
  ["menuCustomers", "customers", "Customers"],
  ["menuPayments", "payments", "Payments"],
  ["menuAnalytics", "analytics", "Analytics"],
  ["menuSettings", "settings", "Settings"],
] as const;

function Field({ label, name, defaultValue, type = "text" }: { label: string; name: string; defaultValue: string; type?: string }) {
  return <label className="grid gap-2 text-xs font-medium text-foreground">{label}<input name={name} type={type} defaultValue={defaultValue} required className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring" /></label>;
}

export default function SettingsForm({ settings }: { settings: Settings }) {
  return (
    <form action={saveAdminSettings} className="space-y-5">
      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-foreground">Website branding</h2>
        <p className="mt-1 text-xs text-muted-foreground">Atur identitas yang tampil di website dan area admin.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Website name" name="siteName" defaultValue={settings.siteName} />
          <Field label="Logo URL" name="logoUrl" defaultValue={settings.logoUrl} />
        </div>
        {settings.logoUrl && <div className="mt-4 flex items-center gap-3 rounded-xl bg-muted p-3"><img src={settings.logoUrl} alt="Current logo" className="h-12 w-12 rounded-lg object-contain" /><span className="text-xs text-muted-foreground">Current logo preview</span></div>}
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-foreground">Admin theme colors</h2>
        <p className="mt-1 text-xs text-muted-foreground">Pilih warna utama, sidebar, dan aksen untuk dashboard admin.</p>
        <div className="mt-5 grid gap-5 sm:grid-cols-3">
          {([["Primary color","primaryColor",settings.primaryColor],["Sidebar color","sidebarColor",settings.sidebarColor],["Accent color","accentColor",settings.accentColor]] as const).map(([label,name,value]) => <label key={name} className="grid gap-2 text-xs font-medium text-foreground">{label}<div className="flex h-11 items-center gap-3 rounded-lg border border-input bg-background px-3"><input aria-label={label} type="color" name={name} defaultValue={value} className="h-7 w-9 cursor-pointer border-0 bg-transparent p-0" /><span className="text-xs text-muted-foreground">{value.toUpperCase()}</span></div></label>)}
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-foreground">Sidebar menu labels</h2>
        <p className="mt-1 text-xs text-muted-foreground">Ubah label menu sesuai kebutuhan. Tujuan/link menu tetap sama.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {menuFields.map(([name,key,fallback]) => <Field key={name} label={fallback} name={name} defaultValue={settings.menuLabels[key] || fallback} />)}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <button type="reset" className="h-10 rounded-lg border border-border px-4 text-xs font-medium text-foreground hover:bg-muted">Reset form</button>
        <button type="submit" className="h-10 rounded-lg bg-primary px-5 text-xs font-semibold text-primary-foreground hover:opacity-90">Save settings</button>
      </div>
    </form>
  );
}
