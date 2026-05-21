"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Text } from "lucide-react";
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { StatusBadge } from "@/components/shared/status-badge";
import type { EnrichedInvoice } from "@/features/invoices/db";
import { formatCurrency, formatDate } from "@/lib/format";
import { InvoiceRowActions } from "./invoice-row-actions";

const INVOICE_STATUS_PRIORITY: Record<string, number> = {
  draft: 0,
  open: 1,
  uncollectible: 2,
  paid: 3,
  void: 4,
};

export const columns: ColumnDef<EnrichedInvoice>[] = [
  {
    id: "brand",
    accessorFn: (row) => row.brand.name,
    header: ({ column }) => (
      <DataTableColumnHeader column={column} label="Brand" />
    ),
    cell: ({ row }) => (
      <div className="font-medium">{row.original.brand.name}</div>
    ),
    meta: {
      label: "Brand",
    },
  },
  {
    id: "campaign",
    accessorFn: (row) => row.campaign.name,
    header: ({ column }) => (
      <DataTableColumnHeader column={column} label="Campaign" />
    ),
    cell: ({ row }) => (
      <div className="text-muted-foreground">{row.original.campaign.name}</div>
    ),
    meta: {
      label: "Campaign",
      placeholder: "Search campaigns...",
      variant: "text",
      icon: Text,
    },
    enableColumnFilter: true,
  },
  {
    id: "amountDue",
    accessorKey: "amountDue",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} label="Amount" />
    ),
    cell: ({ row }) => {
      // Stripe drafts report amount_due = 0 until finalized; fall back to the
      // campaign total so the column stays meaningful for draft rows.
      const amount =
        row.original.status === "draft" && row.original.amountDue === 0
          ? row.original.campaign.totalCents
          : row.original.amountDue;
      return (
        <div className="font-mono tabular-nums">
          {formatCurrency(amount, row.original.currency)}
        </div>
      );
    },
    meta: {
      label: "Amount",
    },
  },
  {
    id: "status",
    accessorKey: "status",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} label="Status" />
    ),
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
    sortingFn: (a, b) => {
      const ap = INVOICE_STATUS_PRIORITY[a.original.status] ?? 99;
      const bp = INVOICE_STATUS_PRIORITY[b.original.status] ?? 99;
      return ap - bp;
    },
    filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
    meta: {
      label: "Status",
      variant: "multiSelect",
      options: [
        { label: "Draft", value: "draft" },
        { label: "Open", value: "open" },
        { label: "Paid", value: "paid" },
        { label: "Void", value: "void" },
        { label: "Uncollectible", value: "uncollectible" },
      ],
    },
    enableColumnFilter: true,
  },
  {
    id: "createdAt",
    accessorKey: "createdAt",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} label="Created" />
    ),
    cell: ({ row }) => (
      <div className="text-muted-foreground">
        {formatDate(row.original.createdAt)}
      </div>
    ),
    meta: {
      label: "Created",
    },
  },
  {
    id: "actions",
    cell: ({ row }) => (
      <InvoiceRowActions
        invoiceId={row.original.id}
        status={row.original.status}
        hostedInvoiceUrl={row.original.hostedInvoiceUrl}
      />
    ),
    enableSorting: false,
    enableHiding: false,
  },
];
