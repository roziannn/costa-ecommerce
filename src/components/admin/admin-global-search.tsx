"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CreditCard, LoaderCircle, Package, Search, ShoppingCart } from "lucide-react";

type SearchResult = { id: string; type: "product" | "order" | "payment"; title: string; subtitle: string; href: string };
type SearchResponse = { results: SearchResult[] };

const groupMeta = {
  product: { label: "Products", icon: Package },
  order: { label: "Orders", icon: ShoppingCart },
  payment: { label: "Payments", icon: CreditCard },
};

export default function AdminGlobalSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/admin/search?q=${encodeURIComponent(term)}`, { signal: controller.signal });
        if (!response.ok) throw new Error("Search failed");
        const data = await response.json() as SearchResponse;
        setResults(data.results);
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError")) setResults([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  useEffect(() => {
    const onShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    document.addEventListener("keydown", onShortcut);
    return () => document.removeEventListener("keydown", onShortcut);
  }, []);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  const grouped = (["product", "order", "payment"] as const)
    .map((type) => ({ type, items: results.filter((item) => item.type === type) }))
    .filter((group) => group.items.length > 0);

  return (
    <div ref={wrapperRef} className="relative w-full">
      <Search size={16} strokeWidth={1.8} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
      <input
        ref={inputRef}
        type="search"
        value={query}
        onChange={(event) => { setQuery(event.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }}
        placeholder="Search products, orders, payments..."
        aria-label="Search products, orders, and payments"
        aria-expanded={open && query.trim().length >= 2}
        aria-controls="admin-global-search-results"
        className="h-10 w-full rounded-full border border-input bg-muted pl-10 pr-14 text-[13px] text-popover-foreground outline-none transition placeholder:text-muted-foreground focus:border-stone-400 focus:bg-background focus:ring-2 focus:ring-stone-200"
      />
      <kbd className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md border border-border bg-background px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">⌘K</kbd>
      {open && query.trim().length >= 2 && (
        <div id="admin-global-search-results" role="listbox" className="absolute left-0 right-0 top-[calc(100%+10px)] z-[80] max-h-[min(70vh,480px)] overflow-y-auto rounded-2xl border border-border bg-popover p-2 text-popover-foreground shadow-2xl">
          {loading ? (
            <div className="flex items-center justify-center gap-2 px-4 py-8 text-xs text-muted-foreground"><LoaderCircle size={15} className="animate-spin" /> Searching...</div>
          ) : grouped.length ? grouped.map(({ type, items }) => {
            const meta = groupMeta[type];
            const Icon = meta.icon;
            return (
              <section key={type} className="py-1">
                <p className="px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{meta.label}</p>
                {items.map((item) => (
                  <Link key={item.id} href={item.href} role="option" onClick={() => { setOpen(false); setQuery(""); }} className="flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-accent hover:text-accent-foreground">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground"><Icon size={16}/></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-semibold">{item.title}</span>
                      <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">{item.subtitle}</span>
                    </span>
                  </Link>
                ))}
              </section>
            );
          }) : (
            <div className="px-4 py-8 text-center">
              <p className="text-xs font-medium text-foreground">No results found</p>
              <p className="mt-1 text-[11px] text-muted-foreground">Try another product name, order number, or payment detail.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
