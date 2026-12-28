"use client";

import { useState } from "react";

type PermissionItem = {
  id: string;
  name: string;
  code: string;
};

export function PermissionGroup({
  module,
  items,
  selectedIds,
  locked = false,
}: {
  module: string;
  items: PermissionItem[];
  selectedIds: string[];
  locked?: boolean;
}) {
  const [checkedIds, setCheckedIds] = useState<string[]>(selectedIds);
  const allChecked = items.length > 0 && items.every((item) => checkedIds.includes(item.id));

  function toggleAll(checked: boolean) {
    const ids = new Set(items.map((item) => item.id));
    setCheckedIds((current) => {
      const remaining = current.filter((id) => !ids.has(id));
      return checked ? [...remaining, ...items.map((item) => item.id)] : remaining;
    });
  }

  function toggleOne(id: string, checked: boolean) {
    setCheckedIds((current) =>
      checked ? [...current, id] : current.filter((item) => item !== id),
    );
  }

  return (
    <div className="border-t border-border first:border-t-0">
      <div className="flex items-center justify-between gap-4 bg-muted/30 px-4 py-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{module}</h3>
        <label className={`flex items-center gap-2 text-xs font-medium ${locked ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}>
          <span>All</span>
          <input
            type="checkbox"
            checked={allChecked}
            disabled={locked || items.length === 0}
            onChange={(event) => toggleAll(event.target.checked)}
            aria-label={`Pilih semua permission untuk ${module}`}
            className="h-4 w-4 accent-primary"
          />
        </label>
      </div>
      <div className="divide-y divide-border/70">
        {items.map((permission) => (
          <label
            key={permission.id}
            className={`flex items-center gap-3 px-4 py-3 transition-colors ${locked ? "cursor-not-allowed opacity-70" : "cursor-pointer hover:bg-muted/30"}`}
          >
            <input
              type="checkbox"
              name="permissionIds"
              value={permission.id}
              checked={checkedIds.includes(permission.id)}
              disabled={locked}
              onChange={(event) => toggleOne(permission.id, event.target.checked)}
              className="h-4 w-4 shrink-0 accent-primary"
            />
            <span className="min-w-0 flex-1 text-sm">{permission.name}</span>
            <code className="hidden text-[11px] text-muted-foreground sm:block">{permission.code}</code>
          </label>
        ))}
      </div>
    </div>
  );
}
