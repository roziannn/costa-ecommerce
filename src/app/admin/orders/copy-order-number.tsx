"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export default function CopyOrderNumber({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  const shortValue = value.length > 12 ? `${value.slice(0, 11)}…` : value;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="flex items-center gap-1.5">
      <span className="font-semibold text-foreground" title={value}>{shortValue}</span>
      <button
        type="button"
        onClick={handleCopy}
        aria-label={copied ? "Order number copied" : "Copy order number"}
        title={copied ? "Copied" : "Copy order number"}
        className="inline-flex h-6 w-6 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        {copied ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
      </button>
    </div>
  );
}
