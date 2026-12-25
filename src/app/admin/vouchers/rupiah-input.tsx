"use client";

import { useState } from "react";

function formatThousands(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export default function RupiahInput({
  name,
  defaultValue = "",
  placeholder,
}: {
  name: string;
  defaultValue?: string | number | null;
  placeholder?: string;
}) {
  const [value, setValue] = useState(() => {
    if (defaultValue == null || defaultValue === "") return "";
    const amount = Number(defaultValue);
    return Number.isFinite(amount) ? formatThousands(String(Math.trunc(amount))) : "";
  });
  return (
    <input
      name={name}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      value={value}
      onChange={(event) => setValue(formatThousands(event.target.value))}
      placeholder={placeholder}
      className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground outline-none transition focus:border-ring focus:ring-2 focus:ring-ring/20"
    />
  );
}
