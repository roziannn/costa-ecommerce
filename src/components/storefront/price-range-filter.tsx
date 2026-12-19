"use client";

import { useState } from "react";

const priceOptions = [
  { value: "50000", label: "Rp50.000" },
  { value: "100000", label: "Rp100.000" },
  { value: "250000", label: "Rp250.000" },
  { value: "500000", label: "Rp500.000" },
  { value: "750000", label: "Rp750.000" },
  { value: "1000000", label: "Rp1.000.000" },
  { value: "1500000", label: "Rp1.500.000" },
  { value: "2000000", label: "Rp2.000.000" },
  { value: "3000000", label: "Rp3.000.000" },
  { value: "5000000", label: "Rp5.000.000" },
  { value: "10000000", label: "Rp10.000.000" },
];

export default function PriceRangeFilter({ initialMin = "", initialMax = "" }: { initialMin?: string; initialMax?: string }) {
  const [minPrice, setMinPrice] = useState(initialMin);
  const [maxPrice, setMaxPrice] = useState(initialMax);

  function changeMin(value: string) {
    setMinPrice(value);
    if (value && maxPrice && Number(value) > Number(maxPrice)) setMaxPrice(value);
  }

  function changeMax(value: string) {
    setMaxPrice(value);
    if (value && minPrice && Number(value) < Number(minPrice)) setMinPrice(value);
  }

  return (
    <div className="grid grid-cols-2 gap-2">
      <div>
        <label htmlFor="minPrice" className="mb-1.5 block text-[10px] text-slate-400">Minimum</label>
        <select id="minPrice" name="minPrice" value={minPrice} onChange={(event) => changeMin(event.target.value)} className="h-10 min-w-0 w-full rounded-sm border border-slate-200 bg-white px-2 text-xs outline-none focus:border-slate-500">
          <option value="">Tanpa minimum</option>
          {priceOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="maxPrice" className="mb-1.5 block text-[10px] text-slate-400">Maksimum</label>
        <select id="maxPrice" name="maxPrice" value={maxPrice} onChange={(event) => changeMax(event.target.value)} className="h-10 min-w-0 w-full rounded-sm border border-slate-200 bg-white px-2 text-xs outline-none focus:border-slate-500">
          <option value="">Tanpa maksimum</option>
          {priceOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </div>
    </div>
  );
}
