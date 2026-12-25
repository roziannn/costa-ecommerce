"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PackageCheck } from "lucide-react";
import { confirmOrderReceived } from "./actions";
import AccountActionToast from "./account-action-toast";

export default function ConfirmOrderReceivedButton({ orderId, returnTo }: { orderId: string; returnTo: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function confirm() {
    setError("");
    startTransition(async () => {
      try {
        await confirmOrderReceived(orderId);
        router.replace(`${returnTo}?notice=received`);
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : "Pesanan gagal dikonfirmasi. Coba lagi.");
      }
    });
  }

  return (
    <>
      <button type="button" onClick={confirm} disabled={pending}
        className="inline-flex items-center gap-2 rounded-full border border-emerald-600 bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:border-emerald-700 hover:bg-emerald-700 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 active:translate-y-0 disabled:cursor-wait disabled:opacity-60">
        <PackageCheck size={15} strokeWidth={2.2}/>
        {pending ? "Mengonfirmasi..." : "Pesanan diterima"}
      </button>
      {error && <AccountActionToast message={error} variant="error"/>}
    </>
  );
}
