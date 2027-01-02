import { and, eq } from "drizzle-orm";

import { db } from "@/db/client";
import { storeSettings } from "@/db/schema";
import { requireModulePermission } from "@/lib/auth/authorization";
import { Card } from "@/components/ui/card";
import BroadcastForm from "./broadcast-form";
import { getBroadcastRecipients } from "./recipients";

export const maxDuration = 300;

type HistoryItem = { subject: string; sent: number; failed: number; sentBy: string | null; sentAt: string };

export default async function BroadcastPage() {
  const { store } = await requireModulePermission("broadcast", "read");
  const [recipients, [saved]] = await Promise.all([
    getBroadcastRecipients(store.id),
    db.select({ settingValue: storeSettings.settingValue }).from(storeSettings)
      .where(and(eq(storeSettings.storeId, store.id), eq(storeSettings.settingKey, "broadcast_history"))).limit(1),
  ]);
  const history = Array.isArray(saved?.settingValue) ? (saved.settingValue as HistoryItem[]) : [];
  const formatDate = (value: string) => new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(new Date(value));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Broadcast Email</h1>
        <p className="mt-1 text-xs text-muted-foreground">Kirim satu pesan ke semua pelanggan aktif ({recipients.length} penerima).</p>
      </div>
      <Card className="p-5"><BroadcastForm recipientCount={recipients.length} /></Card>
      <Card className="p-5">
        <h2 className="text-sm font-semibold">Riwayat pengiriman</h2>
        {history.length === 0 ? <p className="mt-2 text-xs text-muted-foreground">Belum ada broadcast yang dikirim.</p> : (
          <ul className="mt-2 divide-y divide-border">
            {history.map(item => (
              <li key={item.sentAt} className="flex flex-wrap justify-between gap-2 py-3 text-xs">
                <span className="font-medium">{item.subject}</span>
                <span className="text-muted-foreground">{formatDate(item.sentAt)} · terkirim {item.sent}{item.failed ? `, gagal ${item.failed}` : ""} · {item.sentBy}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
