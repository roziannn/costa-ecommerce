"use client";

import { useState } from "react";

export function VoucherValidityFields({ startsAt, endsAt }: { startsAt?: Date | null; endsAt?: Date | null }) {
  const [noExpiry, setNoExpiry] = useState(!startsAt && !endsAt);
  const localValue = (value?: Date | null) => value ? new Date(value.getTime() - value.getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "";
  return <div className="space-y-3">
    <label className="flex items-center gap-2 text-xs">
      <input type="checkbox" name="noExpiry" checked={noExpiry} onChange={(event) => setNoExpiry(event.target.checked)} />
      Tanpa masa berlaku
    </label>
    {!noExpiry && <div className="grid gap-3 sm:grid-cols-2">
      <label className="space-y-1 text-xs"><span>Mulai berlaku</span><input name="startsAt" type="datetime-local" defaultValue={localValue(startsAt)} className="h-10 w-full rounded-md border border-border bg-background px-3"/></label>
      <label className="space-y-1 text-xs"><span>Berakhir</span><input name="endsAt" type="datetime-local" defaultValue={localValue(endsAt)} className="h-10 w-full rounded-md border border-border bg-background px-3"/></label>
    </div>}
    {noExpiry && <p className="text-xs text-muted-foreground">Voucher berlaku terus sampai dinonaktifkan atau kuotanya habis.</p>}
  </div>;
}
