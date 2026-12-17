"use client";

import { Printer } from "lucide-react";

export default function PrintInvoiceButton() {
  return <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-700 print:hidden"><Printer size={15}/> Cetak invoice</button>;
}
