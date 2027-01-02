"use client";

import { useActionState, useState } from "react";
import { Loader2, Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { sendBroadcast, type BroadcastState } from "./actions";

export default function BroadcastForm({ recipientCount }: { recipientCount: number }) {
  const [state, action, pending] = useActionState<BroadcastState, FormData>(sendBroadcast, { ok: true, message: "" });
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  // Konfirmasi berlaku untuk satu kali kirim saja.
  const [confirmedAt, setConfirmedAt] = useState<number | null>(null);
  const confirmed = confirmedAt !== null && confirmedAt === (state.sentAt ?? 0);

  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="broadcast-subject" className="mb-1.5 block text-xs font-semibold">Subjek</label>
        <Input id="broadcast-subject" name="subject" required minLength={3} maxLength={150} value={subject} onChange={event => setSubject(event.target.value)} placeholder="Contoh: Koleksi baru sudah tersedia" />
      </div>
      <div>
        <label htmlFor="broadcast-body" className="mb-1.5 block text-xs font-semibold">Isi email</label>
        <Textarea id="broadcast-body" name="body" required minLength={10} maxLength={10000} rows={10} value={body} onChange={event => setBody(event.target.value)} placeholder="Tulis pesan untuk pelanggan..." />
        <p className="mt-1 text-[11px] text-muted-foreground">Teks biasa. Baris kosong menjadi paragraf baru.</p>
      </div>
      <label className="flex items-center gap-2 text-xs">
        <input type="checkbox" name="confirm" checked={confirmed} onChange={event => setConfirmedAt(event.target.checked ? state.sentAt ?? 0 : null)} />
        Saya yakin mengirim email ini ke {recipientCount} pelanggan.
      </label>
      {state.message && <p role="status" className={`text-xs ${state.ok ? "text-emerald-600" : "text-destructive"}`}>{state.message}</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" name="intent" value="test" variant="outline" disabled={pending}>Kirim tes ke email saya</Button>
        <Button type="submit" name="intent" value="send" disabled={pending || !confirmed || recipientCount === 0}>
          {pending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
          {pending ? "Mengirim..." : "Kirim broadcast"}
        </Button>
      </div>
    </form>
  );
}
