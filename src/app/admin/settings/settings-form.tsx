"use client";

import { useState } from "react";
import { Plus, Trash2, GripVertical, LayoutDashboard, House, Package, Tags, ShoppingCart, Users, CreditCard, ChartNoAxesCombined, Settings as SettingsIcon, Database, Truck, Warehouse, FileText, TicketPercent, Store, Megaphone, Image, Mail, CalendarDays, ClipboardList, ChartPie } from "lucide-react";
import { saveAdminSettings } from "./actions";

export type MenuIcon = "LayoutDashboard" | "House" | "Package" | "Tags" | "ShoppingCart" | "Users" | "CreditCard" | "ChartNoAxesCombined" | "Settings" | "Database" | "Truck" | "Warehouse" | "FileText" | "TicketPercent" | "Store" | "Megaphone" | "Image" | "Mail" | "CalendarDays" | "ClipboardList" | "ChartPie";
export type MenuItem = { id: string; label: string; href: string; icon?: MenuIcon };
type Settings = {
  siteName: string;
  logoUrl: string;
  darkLogoUrl: string;
  primaryColor: string;
  sidebarColor: string;
  accentColor: string;
  menuItems: MenuItem[];
  whatsappNumber: string; instagramUrl: string; tiktokUrl: string; facebookUrl: string; youtubeUrl: string; contactEmail: string;
};

const menuIconChoices: { value: MenuIcon; label: string; Icon: React.ComponentType<{ size?: number; className?: string }> }[] = [
  { value: "LayoutDashboard", label: "Dashboard", Icon: LayoutDashboard }, { value: "House", label: "Home", Icon: House }, { value: "Package", label: "Products", Icon: Package }, { value: "Tags", label: "Categories", Icon: Tags }, { value: "ShoppingCart", label: "Orders", Icon: ShoppingCart }, { value: "Users", label: "Customers", Icon: Users }, { value: "CreditCard", label: "Payments", Icon: CreditCard }, { value: "ChartNoAxesCombined", label: "Analytics", Icon: ChartNoAxesCombined }, { value: "Settings", label: "Settings", Icon: SettingsIcon }, { value: "Database", label: "Backup & Restore", Icon: Database }, { value: "Truck", label: "Shipping", Icon: Truck }, { value: "Warehouse", label: "Inventory", Icon: Warehouse }, { value: "FileText", label: "Pages", Icon: FileText }, { value: "TicketPercent", label: "Discounts", Icon: TicketPercent }, { value: "Store", label: "Store", Icon: Store }, { value: "Megaphone", label: "Marketing", Icon: Megaphone }, { value: "Image", label: "Media", Icon: Image }, { value: "Mail", label: "Messages", Icon: Mail }, { value: "CalendarDays", label: "Calendar", Icon: CalendarDays }, { value: "ClipboardList", label: "Tasks", Icon: ClipboardList }, { value: "ChartPie", label: "Reports", Icon: ChartPie },
];

function Field({ label, name, defaultValue, type = "text", required = true }: { label: string; name: string; defaultValue: string; type?: string; required?: boolean }) {
  return <label className="grid gap-2 text-xs font-medium text-foreground">{label}<input name={name} type={type} defaultValue={defaultValue} required={required} className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring" /></label>;
}

export default function SettingsForm({ settings }: { settings: Settings }) {
  const [menuItems, setMenuItems] = useState<MenuItem[]>(settings.menuItems);
  const [logoPreview, setLogoPreview] = useState(settings.logoUrl);
  const [darkLogoPreview, setDarkLogoPreview] = useState(settings.darkLogoUrl);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const moveMenu = (targetId: string) => {
    if (!draggedId || draggedId === targetId) return;
    setMenuItems((items) => {
      const from = items.findIndex((item) => item.id === draggedId);
      const to = items.findIndex((item) => item.id === targetId);
      if (from < 0 || to < 0) return items;
      const next = [...items];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
    setDraggedId(null);
  };
  const addMenu = () => setMenuItems((items) => [...items, { id: crypto.randomUUID(), label: "", href: "", icon: "LayoutDashboard" }]);
  const updateMenu = (id: string, field: "label" | "href" | "icon", value: string) => setMenuItems((items) => items.map((item) => item.id === id ? field === "icon" ? { ...item, icon: value as MenuIcon } : { ...item, [field]: value } : item));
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
        <div className="mt-5 space-y-5">
          <Field label="Website name" name="siteName" defaultValue={settings.siteName} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid content-start gap-2">
              <input type="hidden" name="logoUrl" defaultValue={settings.logoUrl || ""} />
              <label className="grid gap-2 text-xs font-medium text-foreground">Logo light mode
                <input name="logoFile" type="file" accept="image/png,image/jpeg,image/webp,image/avif" className="h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1 file:text-xs file:font-medium" onChange={(event) => { const file = event.target.files?.[0]; if (file) setLogoPreview(URL.createObjectURL(file)); }} />
                <span className="text-[11px] font-normal text-muted-foreground">Logo untuk tampilan terang. PNG, JPG, WebP, atau AVIF, maksimal 5 MB.</span>
              </label>
              {logoPreview && <div className="flex h-20 items-center rounded-xl border border-border bg-white p-3"><img src={logoPreview} alt="Light mode logo preview" className="max-h-14 max-w-48 object-contain object-left" /></div>}
            </div>
            <div className="grid content-start gap-2">
              <input type="hidden" name="darkLogoUrl" defaultValue={settings.darkLogoUrl || ""} />
              <label className="grid gap-2 text-xs font-medium text-foreground">Logo dark mode
                <input name="darkLogoFile" type="file" accept="image/png,image/jpeg,image/webp,image/avif" className="h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1 file:text-xs file:font-medium" onChange={(event) => { const file = event.target.files?.[0]; if (file) setDarkLogoPreview(URL.createObjectURL(file)); }} />
                <span className="text-[11px] font-normal text-muted-foreground">Logo untuk tampilan gelap. Disarankan menggunakan logo putih transparan. Maksimal 5 MB.</span>
              </label>
              {darkLogoPreview && <div className="flex h-20 items-center rounded-xl border border-border bg-[#1b1b1b] p-3"><img src={darkLogoPreview} alt="Dark mode logo preview" className="max-h-14 max-w-48 object-contain object-left" /></div>}
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-foreground">Contact &amp; social media</h2>
        <p className="mt-1 text-xs text-muted-foreground">Atur kontak yang ditampilkan pada widget Customer Service di website.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="WhatsApp number (contoh: 6281234567890)" name="whatsappNumber" defaultValue={settings.whatsappNumber} required={false} />
          <Field label="Contact email" name="contactEmail" type="email" defaultValue={settings.contactEmail} required={false} />
          <Field label="Instagram URL" name="instagramUrl" defaultValue={settings.instagramUrl} required={false} />
          <Field label="TikTok URL" name="tiktokUrl" defaultValue={settings.tiktokUrl} required={false} />
          <Field label="Facebook URL" name="facebookUrl" defaultValue={settings.facebookUrl} required={false} />
          <Field label="YouTube URL" name="youtubeUrl" defaultValue={settings.youtubeUrl} required={false} />
        </div>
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
        <div className="mt-5 overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[680px] text-left">
            <thead className="bg-muted/60 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              <tr><th className="w-12 px-3 py-3">Order</th><th className="px-3 py-3">Menu name</th><th className="px-3 py-3">Icon</th><th className="px-3 py-3">Path</th><th className="w-14 px-3 py-3 text-center">Action</th></tr>
            </thead>
            <tbody className="divide-y divide-border">
              {menuItems.map((item, index) => <tr key={item.id}
                onDragOver={(event) => { event.preventDefault(); }}
                onDrop={(event) => { event.preventDefault(); moveMenu(item.id); }}
                className={`bg-card transition-colors ${draggedId === item.id ? "opacity-40" : "hover:bg-muted/30"}`}>
                <td className="px-3 py-2.5">
                  <button type="button" draggable onDragStart={() => setDraggedId(item.id)} onDragEnd={() => setDraggedId(null)} aria-label={`Drag menu row ${index + 1}`} title="Drag to reorder" className="flex h-9 w-9 cursor-grab items-center justify-center rounded-lg text-muted-foreground hover:bg-muted active:cursor-grabbing"><GripVertical size={16}/></button>
                </td>
                <td className="px-3 py-2.5"><input value={item.label} onChange={(event) => updateMenu(item.id, "label", event.target.value)} placeholder="e.g. Inventory" className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring" /></td>
                <td className="px-3 py-2.5"><div className="flex items-center gap-2"><select value={item.icon || "LayoutDashboard"} onChange={(event) => updateMenu(item.id, "icon", event.target.value)} aria-label={`Icon for ${item.label || "menu"}`} className="h-9 min-w-0 flex-1 rounded-lg border border-input bg-background px-2 text-xs text-foreground outline-none focus:ring-2 focus:ring-ring">{menuIconChoices.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}</select>{(() => { const IconPreview = menuIconChoices.find((choice) => choice.value === item.icon)?.Icon ?? LayoutDashboard; return <IconPreview size={18} className="shrink-0 text-muted-foreground" />; })()}</div></td>
                <td className="px-3 py-2.5"><input value={item.href} onChange={(event) => updateMenu(item.id, "href", event.target.value)} placeholder="/admin/custom-page" className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring" /></td>
                <td className="px-3 py-2.5 text-center"><button type="button" onClick={() => removeMenu(item.id)} aria-label="Remove menu" className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"><Trash2 size={16}/></button></td>
              </tr>)}
              {!menuItems.length && <tr><td colSpan={5} className="px-4 py-9 text-center text-xs text-muted-foreground">Belum ada menu. Klik Add menu untuk membuat menu pertama.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <button type="reset" className="h-10 rounded-lg border border-border px-4 text-xs font-medium text-foreground hover:bg-muted">Reset form</button>
        <button type="submit" className="h-10 rounded-lg bg-primary px-5 text-xs font-semibold text-primary-foreground hover:opacity-90">Save settings</button>
      </div>
    </form>
  );
}
