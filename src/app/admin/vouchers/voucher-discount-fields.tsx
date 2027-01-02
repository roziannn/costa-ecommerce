"use client";

import { useEffect, useRef, useState } from "react";

const inputClass = "h-10 w-full rounded-md border border-border bg-background px-3";

/** Nominal ditampilkan sebagai ribuan (50.000); persentase dibiarkan angka biasa. */
function formatValue(type: string, raw: string) {
  if (raw === "") return "";
  if (type !== "fixed") return raw;
  return raw.replace(/\D/g, "").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export default function VoucherDiscountFields({ defaultType = "fixed", defaultValue }: { defaultType?: string; defaultValue?: string }) {
  // Nilai dari database berbentuk "50000.00", jadi desimalnya dibuang dulu.
  const initial = defaultValue ? String(Number(defaultValue)) : "";
  const [type, setType] = useState(defaultType);
  const [value, setValue] = useState(() => formatValue(defaultType, initial));
  const selectRef = useRef<HTMLSelectElement>(null);

  // Form di-reset otomatis setelah server action; samakan state dengan pilihan di layar.
  useEffect(() => {
    const select = selectRef.current;
    const form = select?.form;
    if (!select || !form) return;
    const onReset = () => {
      setTimeout(() => {
        setType(select.value);
        setValue(formatValue(select.value, initial));
      });
    };
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, [initial]);

  return (
    <>
      <label className="space-y-1 text-xs">
        <span>Jenis diskon</span>
        <select
          ref={selectRef}
          name="discountType"
          defaultValue={defaultType}
          onChange={(event) => { setType(event.target.value); setValue(""); }}
          className={inputClass}
        >
          <option value="fixed">Potongan nominal (Rp)</option>
          <option value="percent">Persentase (%)</option>
        </select>
      </label>
      <label className="space-y-1 text-xs">
        <span>Nilai diskon</span>
        <span className="relative block">
          {type === "fixed" && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">Rp</span>}
          <input
            key={type}
            name="value"
            required
            {...(type === "fixed"
              ? { type: "text", inputMode: "numeric" as const, placeholder: "50.000" }
              : { type: "number", min: 1, max: 100, step: 1, placeholder: "10" })}
            autoComplete="off"
            value={value}
            onChange={(event) => setValue(formatValue(type, event.target.value))}
            className={type === "fixed" ? `${inputClass} pl-9` : inputClass}
          />
        </span>
      </label>
    </>
  );
}
