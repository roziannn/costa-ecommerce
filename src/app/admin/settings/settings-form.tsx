"use client";

import { useState } from "react";
import { Plus, Trash2, GripVertical } from "lucide-react";
import { saveAdminSettings } from "./actions";

type MenuItem = { id: string; label: string; href: string };
type Settings = {
  siteName: string;
  logoUrl: string;
  primaryColor: string;
  sidebarColor: string;
  accentColor: string;
  menuItems: MenuItem[];
};

function Field({ label, name, defaultValue, type = "text" }: { label: string; name: string; defaultValue: string; type?: string }) {
  return <label className="grid gap-2 text-xs font-medium text-foreground">{label}<input name={name} type={type} defaultValue={defaultValue} required className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring" /></label>;
}

export default function SettingsForm({ settings }: { settings: Settings }) {
  const [menuItems, setMenuItems] = useState<MenuItem[]>(settings.menuItems);
  const addMenu = () => setMenuItems((items) => [...items, { id: crypto.randomUUID(), label: "", href: "" }]);
  const updateMenu = (id: string, field: "label" | "href", value: string) => setMenuItems((items) => items.map((item) => item.id === id ? { ...item, [field]: value } : item));
  const removeMenu = (id: string) => setMenuItems((items) => items.filter((item) => item.id !== id));

  return (
    <form action={saveAdminSettings} className="space-y-5" onSubmit={(event) => {
      if (menuItems.some((item) => !item.label.trim() || !item.href.startsWith("/"))) {
        event.preventDefault();
        alert("Isi nama menu dan path yang diawali / untuk setiap menu.");
        return;
      }
      const input = event.currentTarget.elements.namedItem("menuItems") as HTMLInputElement;
      input.value = JSON.stringify(menuItems);
    }}>
      <input type="hidden" name="menuItems" defaultValue={JSON.stringify(menuItems)} />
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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-sm font-semibold text-foreground">Sidebar menu</h2><p className="mt-1 text-xs text-muted-foreground">Buat menu sendiri. Tentukan nama yang tampil dan URL path sesuai route Next.js yang kamu buat.</p></div>
          <button type="button" onClick={addMenu} className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-xs font-semibold text-foreground hover:bg-muted"><Plus size={15}/> Add menu</button>
        </div>
        <div className="mt-5 space-y-3">
          {menuItems.map((item, index) => <div key={item.id} className="grid gap-3 rounded-xl border border-border bg-background p-3 sm:grid-cols-[20px_1fr_1fr_36px] sm:items-end">
            <div className="hidden h-10 items-center text-muted-foreground sm:flex"><GripVertical size={16}/></div>
            <label className="grid gap-2 text-xs font-medium text-foreground">{`Menu name ${index + 1}`}<input value={item.label} onChange={(event) => updateMenu(item.id, "label", event.target.value)} placeholder="e.g. Inventory" className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring" /></label>
            <label className="grid gap-2 text-xs font-medium text-foreground">Path<input value={item.href} onChange={(event) => updateMenu(item.id, "href", event.target.value)} placeholder="/admin/custom-page" className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring" /></label>
            <button type="button" onClick={() => removeMenu(item.id)} aria-label="Remove menu" className="flex h-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"><Trash2 size={16}/></button>
          </div>)}
          {!menuItems.length && <p className="rounded-xl border border-dashed border-border py-8 text-center text-xs text-muted-foreground">Belum ada menu. Klik Add menu untuk membuat menu pertama.</p>}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <button type="reset" className="h-10 rounded-lg border border-border px-4 text-xs font-medium text-foreground hover:bg-muted">Reset form</button>
        <button type="submit" className="h-10 rounded-lg bg-primary px-5 text-xs font-semibold text-primary-foreground hover:opacity-90">Save settings</button>
      </div>
    </form>
  );
}
