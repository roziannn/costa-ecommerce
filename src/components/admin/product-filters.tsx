"use client";

import { Search } from "lucide-react";
import type { ChangeEvent } from "react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

type ProductFiltersProps = {
  query: string;
  status: string;
  sort: string;
};

export default function ProductFilters({ query, status, sort }: ProductFiltersProps) {
  const submitOnChange = (event: ChangeEvent<HTMLSelectElement>) => {
    event.currentTarget.form?.requestSubmit();
  };

  return (
    <form action="/admin/products" method="get" className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative w-full sm:max-w-[300px]">
        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          aria-label="Search products"
          name="q"
          defaultValue={query}
          placeholder="Search products..."
          className="h-9 w-full pl-9 text-[13px]"
        />
      </div>
      <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center sm:justify-end">
        <label htmlFor="status-filter" className="sr-only">Status</label>
        <Select id="status-filter" name="status" defaultValue={status} onChange={submitOnChange} aria-label="Filter by status" className="sm:w-[160px]">
          <option value="">All statuses</option>
          <option value="active">Normal</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </Select>
        <label htmlFor="order-by-filter" className="sr-only">Order by</label>
        <Select id="order-by-filter" name="sort" defaultValue={sort} onChange={submitOnChange} aria-label="Order products by" className="sm:w-[180px]">
          <option value="newest">Newest</option>
          <option value="oldest">Oldest</option>
          <option value="name_asc">Name: A–Z</option>
          <option value="name_desc">Name: Z–A</option>
          <option value="price_asc">Price: Low to high</option>
          <option value="price_desc">Price: High to low</option>
          <option value="stock_asc">Stock: Low to high</option>
          <option value="stock_desc">Stock: High to low</option>
        </Select>
      </div>
    </form>
  );
}
