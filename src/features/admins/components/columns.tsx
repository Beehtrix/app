"use client";

import type { Column, ColumnDef } from "@tanstack/react-table";
import { AlertTriangle, Text, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAction } from "next-safe-action/hooks";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { PlatformIcon } from "@/components/shared/platform-icon";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { adminDeleteOrganizationAction } from "@/features/admins/actions";
import type { ChannelPlatform } from "@/generated/prisma/enums";
import { formatCurrency, formatDate } from "@/lib/format";

const baseSchema = z.object({
  id: z.string(),
  name: z.string(),
  createdAt: z.date().or(z.string()),
});

export const brandSchema = baseSchema.extend({
  type: z.literal("brand"),
  currency: z.string(),
  totalCampaigns: z.number(),
  unpaidCents: z.number(),
});

export const creatorSchema = baseSchema.extend({
  type: z.literal("creator"),
  currency: z.string(),
  taxCountry: z.string().nullable(),
  totalCampaigns: z.number(),
  channels: z.array(z.string()),
  stripeVerified: z.boolean(),
});

export type BrandRow = z.infer<typeof brandSchema>;
export type CreatorRow = z.infer<typeof creatorSchema>;

const centerHeader = (label: string) =>
  function CenteredHeader<T>({ column }: { column: Column<T, unknown> }) {
    return (
      <div className="flex justify-center">
        <DataTableColumnHeader column={column} label={label} />
      </div>
    );
  };

const nameColumn = <T extends { name: string }>(): ColumnDef<T> => ({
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
});

const createdAtColumn = <
  T extends { createdAt: Date | string },
>(): ColumnDef<T> => ({
  id: "createdAt",
  accessorKey: "createdAt",
  header: centerHeader("Joined"),
  cell: ({ row }) => (
    <div className="text-center text-muted-foreground">
      {formatDate(row.original.createdAt)}
    </div>
  ),
  meta: { label: "Joined" },
});

const actionsColumn = <
  T extends { id: string; name: string },
>(): ColumnDef<T> => ({
  id: "actions",
  cell: ({ row }) => (
    <CellAction id={row.original.id} name={row.original.name} />
  ),
  enableSorting: false,
  enableHiding: false,
});

function currencySymbol(currency: string) {
  try {
    const parts = new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: currency.toUpperCase(),
    }).formatToParts(0);
    return parts.find((p) => p.type === "currency")?.value ?? currency;
  } catch {
    return currency;
  }
}

function countryFlag(iso: string) {
  if (iso.length !== 2) return "";
  const codePoints = iso
    .toUpperCase()
    .split("")
    .map((c) => 127397 + c.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
}

const currencyCell = (currency: string) => (
  <div className="text-center tabular-nums">
    <span className="text-muted-foreground">{currencySymbol(currency)}</span>{" "}
    <span>{currency}</span>
  </div>
);

export const brandColumns: ColumnDef<BrandRow>[] = [
  nameColumn<BrandRow>(),
  {
    id: "currency",
    accessorKey: "currency",
    header: centerHeader("Currency"),
    cell: ({ row }) => currencyCell(row.original.currency),
    meta: { label: "Currency" },
  },
  createdAtColumn<BrandRow>(),
  {
    id: "campaigns",
    accessorKey: "totalCampaigns",
    header: centerHeader("Campaigns"),
    cell: ({ row }) => {
      const { totalCampaigns } = row.original;
      return (
        <div
          className={
            totalCampaigns === 0
              ? "text-center text-muted-foreground tabular-nums"
              : "text-center tabular-nums"
          }
        >
          {totalCampaigns}
        </div>
      );
    },
    meta: { label: "Campaigns" },
  },
  {
    id: "unpaid",
    accessorKey: "unpaidCents",
    header: centerHeader("Unpaid"),
    cell: ({ row }) => {
      const { unpaidCents, currency } = row.original;
      if (unpaidCents <= 0) {
        return (
          <div className="text-center text-muted-foreground tabular-nums">
            -
          </div>
        );
      }
      return (
        <div className="text-center tabular-nums">
          {formatCurrency(unpaidCents, currency)}
        </div>
      );
    },
    meta: { label: "Unpaid" },
  },
  actionsColumn<BrandRow>(),
];

export const creatorColumns: ColumnDef<CreatorRow>[] = [
  nameColumn<CreatorRow>(),
  {
    id: "channels",
    accessorFn: (row) => row.channels.join(","),
    header: centerHeader("Channels"),
    cell: ({ row }) => {
      const channels = row.original.channels;
      if (channels.length === 0) {
        return <div className="text-center text-muted-foreground">-</div>;
      }
      return (
        <div className="flex justify-center items-center gap-1.5">
          {channels.map((p) => (
            <PlatformIcon key={p} platform={p as ChannelPlatform} size={16} />
          ))}
        </div>
      );
    },
    enableSorting: false,
    meta: { label: "Channels" },
  },
  {
    id: "country",
    accessorKey: "taxCountry",
    header: centerHeader("Country"),
    cell: ({ row }) => {
      const country = row.original.taxCountry;
      if (!country) {
        return (
          <div className="text-center text-muted-foreground tabular-nums">
            -
          </div>
        );
      }
      return (
        <div className="text-center tabular-nums">
          <span aria-hidden>{countryFlag(country)}</span>{" "}
          <span>{country.toUpperCase()}</span>
        </div>
      );
    },
    meta: { label: "Country" },
  },
  {
    id: "currency",
    accessorKey: "currency",
    header: centerHeader("Currency"),
    cell: ({ row }) => currencyCell(row.original.currency),
    meta: { label: "Currency" },
  },
  {
    id: "stripeVerified",
    accessorKey: "stripeVerified",
    header: centerHeader("Stripe Account"),
    cell: ({ row }) => (
      <div className="flex justify-center">
        <StatusBadge
          status={row.original.stripeVerified ? "verified" : "unverified"}
        />
      </div>
    ),
    meta: { label: "Stripe Account" },
  },
  createdAtColumn<CreatorRow>(),
  {
    id: "campaigns",
    accessorKey: "totalCampaigns",
    header: centerHeader("Campaigns"),
    cell: ({ row }) => (
      <div
        className={
          row.original.totalCampaigns === 0
            ? "text-center text-muted-foreground tabular-nums"
            : "text-center tabular-nums"
        }
      >
        {row.original.totalCampaigns}
      </div>
    ),
    meta: { label: "Campaigns" },
  },
  actionsColumn<CreatorRow>(),
];

function CellAction({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [deleteOpen, setDeleteOpen] = useState(false);

  const { execute: deleteOrg, isPending: isDeleting } = useAction(
    adminDeleteOrganizationAction,
    {
      onSuccess: () => {
        toast.success("Organization deleted");
        router.refresh();
      },
      onError: ({ error }) => {
        toast.error(error.serverError ?? "Failed to delete organization");
      },
    },
  );

  return (
    <div className="flex gap-2 justify-end">
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-destructive/10 text-destructive">
              <AlertTriangle />
            </AlertDialogMedia>
            <AlertDialogTitle>Delete this organization?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete <strong>{name}</strong> and all
              associated data. Campaigns, members, invitations, and channels.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => deleteOrg({ id })}
            >
              Delete organization
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Delete organization"
            className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
            onClick={() => setDeleteOpen(true)}
            disabled={isDeleting}
          >
            <Trash2 />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Delete</TooltipContent>
      </Tooltip>
    </div>
  );
}
