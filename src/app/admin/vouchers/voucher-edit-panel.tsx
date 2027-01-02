"use client";

import { useState, type ReactNode } from "react";
import { VoucherSavingContext } from "./voucher-submit-button";

/** <details> voucher yang tidak bisa dilipat selama perubahan sedang disimpan. */
export default function VoucherEditPanel({ className, children }: { className?: string; children: ReactNode }) {
  const [saving, setSaving] = useState(false);

  return (
    <details
      className={className}
      onClick={(event) => {
        if (saving && (event.target as Element).closest("summary")) event.preventDefault();
      }}
    >
      <VoucherSavingContext.Provider value={setSaving}>{children}</VoucherSavingContext.Provider>
    </details>
  );
}
