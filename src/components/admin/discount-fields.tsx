"use client";

import { useState } from "react";

const fieldClass = "mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-300 focus:ring-4 focus:ring-blue-50";

export default function DiscountFields({
  defaultEnabled = false,
  defaultPercent = "",
}: {
  defaultEnabled?: boolean;
  defaultPercent?: string;
}) {
  const [enabled, setEnabled] = useState(defaultEnabled);

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Discount</h2>
          <p className="mt-1 text-xs text-slate-400">Apply a percentage discount to this product.</p>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2.5">
          <span className="text-xs font-medium text-slate-600">{enabled ? "Active" : "Inactive"}</span>
          <input
            type="checkbox"
            name="discountEnabled"
            checked={enabled}
            onChange={(event) => setEnabled(event.target.checked)}
            className="peer sr-only"
          />
          <span className="relative h-6 w-11 rounded-full bg-slate-200 transition peer-checked:bg-blue-600 after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white after:shadow-sm after:transition-transform peer-checked:after:translate-x-5" />
        </label>
      </div>
      <div className="mt-4 max-w-xs">
        <label htmlFor="discountPercent" className="text-xs font-semibold text-slate-700">Discount percentage (%)</label>
        <div className="relative">
          <input
            id="discountPercent"
            name="discountPercent"
            type="number"
            min="1"
            max="99"
            step="1"
            required={enabled}
            disabled={!enabled}
            defaultValue={defaultPercent}
            placeholder="e.g. 15"
            className={fieldClass + " pr-10 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400"}
          />
          <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400">%</span>
        </div>
        <p className="mt-1.5 text-[11px] text-slate-400">
          {enabled ? "Discount is active. The original price will be calculated automatically." : "Turn on the switch to set a discount."}
        </p>
      </div>
    </section>
  );
}
