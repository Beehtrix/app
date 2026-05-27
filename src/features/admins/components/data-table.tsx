"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DataTable } from "@/components/data-table/data-table";
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar";
import { Button } from "@/components/ui/button";
import { useDataTable } from "@/hooks/use-data-table";
import {
  type BrandRow,
  brandColumns,
  type CreatorRow,
  creatorColumns,
} from "./columns";

type BrandsProps = {
  data: BrandRow[];
  basePath: string;
  organizationType: "brand";
};

type CreatorsProps = {
  data: CreatorRow[];
  basePath: string;
  organizationType: "creator";
};

type DataTableProps = BrandsProps | CreatorsProps;

export function OrganizationsDataTable(props: DataTableProps) {
  if (props.organizationType === "brand") {
    return (
      <OrganizationsTable
        data={props.data}
        columns={brandColumns}
        basePath={props.basePath}
        organizationType="brand"
      />
    );
  }
  return (
    <OrganizationsTable
      data={props.data}
      columns={creatorColumns}
      basePath={props.basePath}
      organizationType="creator"
    />
  );
}

function OrganizationsTable<
  TRow extends { id: string; createdAt: Date | string },
>({
  data,
  columns,
  basePath,
  organizationType,
}: {
  data: TRow[];
  // biome-ignore lint/suspicious/noExplicitAny: column generics
  columns: any;
  basePath: string;
  organizationType: "brand" | "creator";
}) {
  const router = useRouter();
  const { table } = useDataTable({
    data,
    columns,
    pageCount: Math.ceil(data.length / 10),
    initialState: {
      sorting: [{ id: "createdAt" as Extract<keyof TRow, string>, desc: true }],
      pagination: { pageSize: 10, pageIndex: 0 },
    },
    getRowId: (row: TRow) => row.id,
  });

  return (
    <DataTable
      table={table}
      onRowClick={(row) =>
        router.push(`${basePath}/${(row.original as TRow).id}`)
      }
    >
      <DataTableToolbar table={table}>
        <Button size="sm" asChild>
          <Link href={`/admin/${organizationType}s/new`}>
            <Plus data-icon="inline-start" />
            Add {organizationType}
          </Link>
        </Button>
      </DataTableToolbar>
    </DataTable>
  );
}
