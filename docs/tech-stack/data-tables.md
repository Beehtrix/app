# Data tables

Data tables are built on **TanStack Table v8** wrapped by the **`useDataTable`** hook (from the diceui pattern) and rendered through a shared **`<DataTable>`** component. State (sort, filters, pagination) is URL-synced via **nuqs**, so links and refreshes preserve the view.

There is one canonical table component. Every list view in the app composes it the same way: a `columns.tsx` file, a feature-level `data-table.tsx` wrapper that calls `useDataTable`, and the shared `<DataTable>` from `src/components/data-table/`.

## Stack

| Layer | Library | Role |
|-------|---------|------|
| Table state | `@tanstack/react-table` | Sorting, filtering, pagination, selection, visibility |
| URL sync | `nuqs` | Persists sort/filters/page to query string |
| Hook | `src/hooks/use-data-table.ts` | Wires TanStack + nuqs, exposes a `table` instance |
| Row UI | `src/components/ui/table.tsx` | shadcn `<Table>` / `<TableRow>` primitives |
| Wrapper | `src/components/data-table/data-table.tsx` | Renders header + body + pagination |
| Toolbar | `data-table-toolbar.tsx`, `data-table-filter-menu.tsx`, ... | Filters, column visibility, search |
| Column header | `data-table-column-header.tsx` | Sortable header with label + icon |

## File layout per feature

```
src/features/<feature>/components/<scope>/
  columns.tsx       # ColumnDef[] + Cell components (e.g. CellAction)
  data-table.tsx    # Calls useDataTable, renders <DataTable>
```

`<scope>` is usually `admin/` (admin-only app — see CLAUDE.md). Today's tables live under:

- `src/features/admins/components/` (organizations)
- `src/features/campaigns/components/admin/`
- `src/features/invoices/components/admin/`
- `src/features/notifications/components/admin/`
- `src/features/payouts/components/admin/`

## Anatomy

### 1. Columns (`columns.tsx`)

```tsx
"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Text } from "lucide-react";
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";

export const columns: ColumnDef<Organization>[] = [
  {
    id: "name",
    accessorKey: "name",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} label="Name" />
    ),
    cell: ({ row }) => <div className="font-medium">{row.original.name}</div>,
    meta: {
      label: "Name",
      placeholder: "Search organizations...",
      variant: "text",
      icon: Text,
    },
    enableColumnFilter: true,
  },
  // ...
  {
    id: "actions",
    cell: ({ row }) => <CellAction row={row} />,
    enableSorting: false,
    enableHiding: false,
  },
];
```

**Cells must be plain content, not links.** Row navigation is owned by the `<DataTable>` wrapper, not by per-cell links. Do not wrap cells in `<Link>` or a router push handler; just render the visual content.

**`meta` drives the toolbar.** The toolbar reads `column.columnDef.meta` for `label`, `placeholder`, `variant` (`text` / `select` / `multiSelect` / `date` / `range`), `icon`, and `options`. Without `meta`, a column does not appear in the filter menu.

**Actions column.** A trailing `id: "actions"` column hosts per-row controls (delete, etc.). Set `enableSorting: false` and `enableHiding: false`. Render interactive elements (buttons, menus) inside — the row click handler ignores clicks on them automatically (see Row interaction below).

### 2. `useDataTable` hook + feature wrapper (`data-table.tsx`)

```tsx
"use client";

import { useRouter } from "next/navigation";
import { DataTable } from "@/components/data-table/data-table";
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar";
import { useDataTable } from "@/hooks/use-data-table";
import { columns } from "./columns";

export function CampaignsDataTable({ data }: { data: CampaignWithRelations[] }) {
  const router = useRouter();
  const { table } = useDataTable({
    data,
    columns,
    pageCount: Math.ceil(data.length / 10),
    initialState: {
      sorting: [{ id: "createdAt", desc: true }],
      pagination: { pageSize: 10, pageIndex: 0 },
    },
    getRowId: (row) => row.id,
  });

  return (
    <DataTable
      table={table}
      onRowClick={(row) => router.push(`/admin/campaigns/${row.original.id}`)}
    >
      <DataTableToolbar table={table} />
    </DataTable>
  );
}
```

- Always provide `getRowId` so selection state survives re-renders (default uses the array index).
- `pageCount` is computed client-side when `data` is fully loaded. Server-paginated tables pass a real `pageCount` and use the table's `manual*` modes.
- The toolbar is a child of `<DataTable>` so it can sit above the table inside the same flex column.

## Row interaction

`<DataTable>` exposes a single hook for row interactivity: `onRowClick`.

```tsx
<DataTable
  table={table}
  onRowClick={(row) => router.push(`/admin/campaigns/${row.original.id}`)}
>
```

Behavior:

- The whole row becomes clickable; `cursor-pointer` is applied.
- Clicks that originate inside an interactive descendant (`a, button, input, select, textarea, [role='checkbox'], [role='menuitem']`) are ignored, so action buttons, row checkboxes, and dropdown menus continue to work without `stopPropagation`.
- Use `router.push` for navigation. For dialog-opening rows (e.g. notification quick-actions), pass an async handler that runs the side effect first.

**Do not** use a `<Link>`-based row pattern. We tried it (the deprecated `getRowHref` / `<RowLink>` approach) and reverted: it required every cell to know about routing, broke the visual consistency of cell content, and added a context provider per row. The single `onRowClick` is the canonical approach.

Trade-off accepted: middle-click / cmd-click do not open a new tab. If a table needs that, add an explicit "open in new tab" affordance in the actions column rather than reintroducing per-cell links.

## Row hover

Row hover styling comes from the shadcn `<TableRow>` primitive (`hover:bg-muted/50`) — the same hover shown in the [shadcn data-table example](https://ui.shadcn.com/docs/components/radix/data-table#basic-table). It applies to every row, regardless of whether `onRowClick` is set, and is the only hover state the table uses.

`<DataTable>` must not override this hover with a different token (`accent`, `secondary`, etc.). The `group/row` class on the row is retained so cells can opt into group-hover effects, but the row background itself stays on `muted/50`.

Selected rows (`data-state="selected"`) get `bg-muted` from the same primitive, so a selected row remains visually distinct on hover.

## Toolbar, filters, selection

- **`DataTableToolbar`** — filter inputs, search, column visibility. Columns opt in by declaring `meta` (see Columns above).
- **`DataTableColumnHeader`** — sortable header with click-to-sort and a small icon affordance. Use it inside every `header` that should be sortable.
- **Bulk actions** — when rows are selectable, add a checkbox column at index 0 and render an `<ActionBar>` (see `notifications/` and `payouts/` tables) that opens when `table.getSelectedRowModel().rows.length > 0`. Reset selection with `table.resetRowSelection()` after a bulk action completes.

## Pagination

`<DataTablePagination>` is rendered automatically by `<DataTable>`. Page size and page index are URL-synced via nuqs (keys `page`, `perPage`). To pre-select a page size, set it in `initialState.pagination`.

## Conventions

1. **One `<DataTable>`, one `onRowClick`.** No per-cell links, no `getRowHref`, no row-level `<Link>` wrappers.
2. **Hover stays `muted/50`.** Do not override the shadcn default.
3. **Cells render content, not navigation.** Routing is the wrapper's job.
4. **Interactive descendants are safe.** Buttons, menus, and checkboxes inside cells do not need `stopPropagation` — the row click handler skips them.
5. **Always set `getRowId`.** Use the stable backend id, not the array index.
6. **Columns declare `meta`** to participate in the filter toolbar.
7. **Actions column is last** and disables sorting + hiding.
8. **Selection-driven UI** belongs in an `<ActionBar>` (or `<AlertDialog>` for confirmations), not in the toolbar.
