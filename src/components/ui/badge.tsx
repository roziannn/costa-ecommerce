import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type Variant = "default" | "secondary" | "outline" | "destructive" | "success" | "warning";
const variants: Record<Variant, string> = {
  default: "border-transparent bg-primary/10 text-primary",
  secondary: "border-transparent bg-muted text-muted-foreground",
  outline: "border-border bg-transparent text-foreground",
  destructive: "border-transparent bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300",
  success: "border-transparent bg-emerald-50 text-emerald-700 dark:bg-[#062a22] dark:text-[#55dfb5]",
  warning: "border-transparent bg-amber-50 text-amber-700 dark:bg-[#33250a] dark:text-[#f5c76a]",
};

export function Badge({ className, variant = "default", ...props }: HTMLAttributes<HTMLSpanElement> & { variant?: Variant }) {
  return (
    <span
      className={cn(
        "inline-flex min-h-8 items-center justify-center whitespace-nowrap rounded-full border border-transparent px-4 py-1.5 text-[12px] font-semibold leading-none tracking-normal",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
