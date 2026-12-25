import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cloneElement, Fragment, isValidElement, type ReactElement, type ReactNode } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export function normalizeAdminTableCell(value: ReactNode): ReactNode {
  if (value === null || value === undefined) {
    return <span className="text-muted-foreground">NA</span>;
  }

  if (typeof value === "string") {
    const normalized = value.trim();
    if (!normalized || normalized === "-" || normalized === "—" || normalized === "–") {
      return <span className="text-muted-foreground">NA</span>;
    }
    return value;
  }

  if (Array.isArray(value)) {
    if (value.length === 0) return <span className="text-muted-foreground">NA</span>;
    return value.map((child, index) => (
      <Fragment key={index}>{normalizeAdminTableCell(child)}</Fragment>
    ));
  }

  if (isValidElement(value)) {
    const props = value.props as { children?: ReactNode };
    if (props.children === undefined) return value;
    return cloneElement(value as ReactElement<{ children?: ReactNode }>, {
      children: normalizeAdminTableCell(props.children),
    });
  }

  return value;
}

export type AdminTableColumn<T> = {
  key: string;
  header: string;
  render: (row: T, index: number) => ReactNode;
  headerClassName?: string;
  cellClassName?: string;
};

export default function AdminDataTable<T extends { id: string }>({
  rows, columns, page, totalPages, totalCount, pageSize = 10, basePath,
  query = "", status = "", sort = "", emptyTitle = "No data yet",
  emptyDescription = "Data will appear here once available.", emptyAction, toolbar, minWidth = "800px",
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

  const pageLinkClass = "inline-flex h-8 w-8 items-center justify-center rounded-md border border-input bg-background text-foreground shadow-sm transition-colors hover:bg-muted hover:text-foreground";
  const disabledClass = "pointer-events-none opacity-40";

  return (
    <div className="overflow-hidden rounded-xl border border-border/80 bg-card text-card-foreground shadow-sm">
      {toolbar && <div className="flex flex-col gap-3 border-b border-border/70 bg-card px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">{toolbar}</div>}
      {rows.length ? (
        <div className="overflow-x-auto">
          <Table className="text-[13px]" style={{ minWidth }}>
            <TableHeader>
              <TableRow className="border-b border-border/70 bg-muted/30 hover:bg-muted/30">
                {columns.map((column) => (
                  <TableHead key={column.key} className={column.headerClassName ?? "h-11 px-4 text-xs font-medium tracking-[0.01em] text-muted-foreground"}>
                    {column.header}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row, index) => (
                <TableRow key={`${row.id}-${index}`} className="border-b border-border/60 text-sm text-foreground transition-colors hover:bg-muted/40 data-[state=selected]:bg-muted">
                  {columns.map((column) => (
                    <TableCell key={column.key} className={column.cellClassName ?? "px-4 py-3.5 align-middle"}>
                      {normalizeAdminTableCell(column.render(row, (page - 1) * pageSize + index))}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="px-6 py-16 text-center">
          <h2 className="text-sm font-semibold text-foreground">{emptyTitle}</h2>
          <p className="mt-1 text-xs text-muted-foreground">{emptyDescription}</p>
          {emptyAction}
        </div>
      )}
      <div className="flex flex-col gap-3 border-t border-border/70 bg-card px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-xs text-muted-foreground">
          Showing {totalCount === 0 ? 0 : (page - 1) * pageSize + 1}–{Math.min(page * pageSize, totalCount)} of {totalCount} records
        </span>
        <div className="flex items-center justify-end gap-2">
          <Link href={pageHref(Math.max(1, page - 1))} aria-label="Previous page" title="Previous page" aria-disabled={page === 1} tabIndex={page === 1 ? -1 : 0} className={pageLinkClass + (page === 1 ? " " + disabledClass : "")}>
            <ChevronLeft size={16} />
          </Link>
          <span className="min-w-12 text-center text-xs tabular-nums text-muted-foreground">{page} / {totalPages}</span>
          <Link href={pageHref(Math.min(totalPages, page + 1))} aria-label="Next page" title="Next page" aria-disabled={page === totalPages} tabIndex={page === totalPages ? -1 : 0} className={pageLinkClass + (page === totalPages ? " " + disabledClass : "")}>
            <ChevronRight size={16} />
          </Link>
        </div>
      </div>
    </div>
  );
}
