import Link from "next/link";
import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

export type AdminTableColumn<T> = {
  key: string;
  header: string;
  render: (row: T, index: number) => ReactNode;
  headerClassName?: string;
  cellClassName?: string;
};

export default function AdminDataTable<T extends { id: string }>({
  rows,
  columns,
  page,
  totalPages,
  totalCount,
  pageSize = 10,
  basePath,
  query = "",
  status = "",
  sort = "",
  emptyTitle = "No data yet",
  emptyDescription = "Data will appear here once available.",
  emptyAction,
  toolbar,
  minWidth = "800px",
}: {
  rows: T[];
  columns: AdminTableColumn<T>[];
  page: number;
  totalPages: number;
  totalCount: number;
  pageSize?: number;
  basePath: string;
  query?: string;
  status?: string;
  sort?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  toolbar?: ReactNode;
  minWidth?: string;
}) {
  const pageHref = (targetPage: number) => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (status) params.set("status", status);
    if (sort) params.set("sort", sort);
    params.set("page", String(targetPage));
    return basePath + "?" + params.toString();
  };

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      {toolbar && (
        <div className="flex flex-col gap-2 border-b border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          {toolbar}
        </div>
      )}
      {rows.length ? (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left" style={{ minWidth }}>
            <thead>
              <tr className="border-b border-slate-200 bg-white text-[11px] font-semibold text-slate-600">
                {columns.map((column) => (
                  <th key={column.key} className={column.headerClassName ?? "px-4 py-3.5"}>
                    {column.header}
                    {column.header && <ChevronDown size={13} strokeWidth={1.8} className="ml-1 inline-block align-middle text-slate-400" />}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row, index) => (
                <tr key={row.id} className="text-xs text-slate-600 transition-colors hover:bg-slate-50/70">
                  {columns.map((column) => (
                    <td key={column.key} className={column.cellClassName ?? "px-4 py-4"}>
                      {column.render(row, (page - 1) * pageSize + index)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="px-6 py-16 text-center">
          <h2 className="text-sm font-semibold text-slate-800">{emptyTitle}</h2>
          <p className="mt-1 text-xs text-slate-400">{emptyDescription}</p>
          {emptyAction}
        </div>
      )}
      <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-[11px] text-slate-500">
          Showing {totalCount === 0 ? 0 : (page - 1) * pageSize + 1}–{Math.min(page * pageSize, totalCount)} of {totalCount} records
        </span>
        <div className="flex items-center justify-end gap-1.5">
          <Link href={pageHref(Math.max(1, page - 1))} aria-disabled={page === 1} tabIndex={page === 1 ? -1 : 0} className={page === 1 ? "pointer-events-none inline-flex h-8 items-center gap-1 rounded-md border border-slate-100 px-2.5 text-[11px] font-medium text-slate-300" : "inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 px-2.5 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50"}>
            <ChevronDown size={13} className="rotate-90" /> Previous
          </Link>
          <span className="px-2 text-[11px] tabular-nums text-slate-500">{page} / {totalPages}</span>
          <Link href={pageHref(Math.min(totalPages, page + 1))} aria-disabled={page === totalPages} tabIndex={page === totalPages ? -1 : 0} className={page === totalPages ? "pointer-events-none inline-flex h-8 items-center gap-1 rounded-md border border-slate-100 px-2.5 text-[11px] font-medium text-slate-300" : "inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 px-2.5 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50"}>
            Next <ChevronDown size={13} className="-rotate-90" />
          </Link>
        </div>
      </div>
    </div>
  );
}
