"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { db } from "@/db/client";
import { storeSettings } from "@/db/schema";
import { requireModulePermission } from "@/lib/auth/authorization";
import { sendBrevoEmail } from "@/lib/email/brevo";
import { getBroadcastRecipients } from "./recipients";

// Batas per pengiriman agar request tidak timeout dan kuota Brevo tidak habis sekaligus.
const MAX_RECIPIENTS = 300;
const BATCH_SIZE = 5;
const HISTORY_KEY = "broadcast_history";

export type BroadcastState = { ok: boolean; message: string; sentAt?: number };

const schema = z.object({
  subject: z.string().trim().min(3, "Subjek minimal 3 karakter.").max(150, "Subjek maksimal 150 karakter."),
  body: z.string().trim().min(10, "Isi email minimal 10 karakter.").max(10000, "Isi email maksimal 10.000 karakter."),
});

function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function toHtml(body: string) {
  const paragraphs = body.split(/\n\s*\n/)
    .map(text => `<p style="margin:0 0 16px">${escapeHtml(text).replace(/\n/g, "<br>")}</p>`).join("");
  return `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.7;color:#1c1917;max-width:560px">${paragraphs}</div>`;
}

export async function sendBroadcast(_previous: BroadcastState, formData: FormData): Promise<BroadcastState> {
  const { store, user } = await requireModulePermission("broadcast", "create");
  const parsed = schema.safeParse({ subject: formData.get("subject"), body: formData.get("body") });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  const { subject, body } = parsed.data;
  const email = { subject, htmlContent: toHtml(body), textContent: body };

  if (formData.get("intent") === "test") {
    if (!user.email) return { ok: false, message: "Akun admin ini tidak punya alamat email." };
    try {
      await sendBrevoEmail({ ...email, to: { email: user.email }, subject: `[TES] ${subject}` });
    } catch (error) {
      return { ok: false, message: error instanceof Error ? error.message : "Gagal mengirim email tes." };
    }
    return { ok: true, message: `Email tes terkirim ke ${user.email}.` };
  }

  if (formData.get("confirm") !== "on") return { ok: false, message: "Centang konfirmasi sebelum mengirim." };
  const recipients = await getBroadcastRecipients(store.id);
  if (!recipients.length) return { ok: false, message: "Belum ada pelanggan aktif untuk dikirimi." };
  if (recipients.length > MAX_RECIPIENTS) {
    return { ok: false, message: `Penerima ${recipients.length}, melebihi batas ${MAX_RECIPIENTS} per pengiriman.` };
  }

  // Satu email per penerima supaya alamat pelanggan lain tidak terlihat.
  let sent = 0;
  let firstError = "";
  for (let index = 0; index < recipients.length; index += BATCH_SIZE) {
    const results = await Promise.allSettled(recipients.slice(index, index + BATCH_SIZE).map(recipient =>
      sendBrevoEmail({ ...email, to: { email: recipient.email, name: recipient.fullName ?? undefined } })));
    for (const result of results) {
      if (result.status === "fulfilled") sent += 1;
      else firstError ||= result.reason instanceof Error ? result.reason.message : "Kesalahan tidak diketahui.";
    }
  }
  const failed = recipients.length - sent;

  const [saved] = await db.select({ settingValue: storeSettings.settingValue }).from(storeSettings)
    .where(and(eq(storeSettings.storeId, store.id), eq(storeSettings.settingKey, HISTORY_KEY))).limit(1);
  const history = Array.isArray(saved?.settingValue) ? saved.settingValue : [];
  const value = [{ subject, sent, failed, sentBy: user.email, sentAt: new Date().toISOString() }, ...history].slice(0, 20);
  await db.insert(storeSettings)
    .values({ storeId: store.id, settingKey: HISTORY_KEY, settingValue: value, isPublic: false })
    .onConflictDoUpdate({
      target: [storeSettings.storeId, storeSettings.settingKey],
      set: { settingValue: value, updatedAt: new Date() },
    });

  revalidatePath("/admin/broadcast");
  return failed
    ? { ok: false, message: `Terkirim ${sent}, gagal ${failed}. ${firstError}`, sentAt: Date.now() }
    : { ok: true, message: `Broadcast terkirim ke ${sent} pelanggan.`, sentAt: Date.now() };
}
