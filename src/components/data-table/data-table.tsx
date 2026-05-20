"use client";

import {
  flexRender,
  type Row,
  type Table as TanstackTable,
} from "@tanstack/react-table";
import Link from "next/link";
import type * as React from "react";
import { createContext, useContext } from "react";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getColumnPinningStyle } from "@/lib/data-table";
import { cn } from "@/lib/utils";

const INTERACTIVE_SELECTORS =
  "a, button, input, select, textarea, [role='checkbox'], [role='menuitem']";

const RowHrefContext = createContext<string | null>(null);

/**
 * Renders children as a Next `<Link>` when the row has an href via `getRowHref`,
 * so middle-click / cmd-click / right-click work as real link gestures.
 */
export function RowLink({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const href = useContext(RowHrefContext);
  if (!href) return <>{children}</>;
  return (
    <Link
      href={href}
      className={cn(
        "block rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-offset-2",
        className,
      )}
    >
      {children}
    </Link>
  );
}

interface DataTableProps<TData> extends React.ComponentProps<"div"> {
  table: TanstackTable<TData>;
  /**
   * @deprecated Prefer `getRowHref` + `<RowLink>`. Still supported for rows whose
   * click opens a dialog rather than navigates.
   */
  onRowClick?: (row: Row<TData>) => void;
  /** Mutually exclusive with `onRowClick`. */
  getRowHref?: (row: Row<TData>) => string;
}

export function DataTable<TData>({
  table,
  onRowClick,
  getRowHref,
  children,
  className,
  ...props
}: DataTableProps<TData>) {
  return (
    <div
      className={cn("flex w-full flex-col gap-2.5 overflow-auto", className)}
      {...props}
    >
      {children}
      <div className="overflow-hidden rounded-lg border border-border/60 shadow-sm">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    colSpan={header.colSpan}
                    style={{
                      ...getColumnPinningStyle({ column: header.column }),
                    }}
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => {
                const rowHref = getRowHref?.(row) ?? null;
                return (
                  <RowHrefContext.Provider key={row.id} value={rowHref}>
                    <TableRow
                      data-state={row.getIsSelected() && "selected"}
                      className={cn(
                        "group/row",
                        onRowClick && "cursor-pointer",
                      )}
                      onClick={
                        onRowClick
                          ? (event) => {
                              const target = event.target as HTMLElement;
                              if (target.closest(INTERACTIVE_SELECTORS)) return;
                              onRowClick(row);
                            }
                          : undefined
                      }
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell
                          key={cell.id}
                          style={{
                            ...getColumnPinningStyle({ column: cell.column }),
                          }}
                        >
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext(),
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  </RowHrefContext.Provider>
                );
              })
            ) : (
              <TableRow>
                <TableCell
                  colSpan={table.getAllColumns().length}
                  className="h-24 text-center"
                >
                  No results.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex flex-col gap-2.5">
        <DataTablePagination table={table} />
      </div>
    </div>
  );
}
