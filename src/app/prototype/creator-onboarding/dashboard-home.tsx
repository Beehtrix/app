"use client";

import { Inbox } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { formatCurrency, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { EARNINGS, STATUS_HINTS, WORK_ROWS } from "./fake-data";

interface DashboardHomeProps {
  hasWork: boolean;
}

export function EarningsSummary({ hasWork }: DashboardHomeProps) {
  const paid = hasWork ? EARNINGS.paidCents : 0;
  const inProgress = hasWork ? EARNINGS.inProgressCents : 0;
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <SummaryCard label="Total paid" cents={paid} hint="Transfers completed" />
      <SummaryCard
        label="In progress"
        cents={inProgress}
        hint="Approved or awaiting approval"
      />
    </div>
  );
}

function SummaryCard({
  label,
  cents,
  hint,
}: {
  label: string;
  cents: number;
  hint: string;
}) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle
          className={cn(
            "font-mono text-2xl tabular-nums",
            cents === 0 && "text-muted-foreground/60",
          )}
        >
          {formatCurrency(cents, "EUR")}
        </CardTitle>
      </CardHeader>
      <CardContent className="text-xs text-muted-foreground">
        {hint}
      </CardContent>
    </Card>
  );
}

export function WorkTable({
  hasWork,
  emptyDescription = "Once you're added to a campaign it shows up here.",
}: DashboardHomeProps & { emptyDescription?: string }) {
  return (
    <Card size="sm" className="gap-0 pb-0">
      <CardHeader className="border-b pb-4">
        <CardTitle>Your work</CardTitle>
        <CardDescription>
          Every deliverable you are booked for and where its payout stands.
        </CardDescription>
      </CardHeader>
      <CardContent className="px-0">
        {hasWork ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Campaign</TableHead>
                <TableHead>Deliverable</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="pr-4 text-right">Payout</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {WORK_ROWS.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="pl-4">
                    <div className="font-medium">{row.campaign}</div>
                    <div className="text-xs text-muted-foreground">
                      {row.brand}
                    </div>
                  </TableCell>
                  <TableCell>{row.deliverable}</TableCell>
                  <TableCell className="text-right font-mono tabular-nums">
                    {formatCurrency(row.amountCents, "EUR")}
                  </TableCell>
                  <TableCell>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span className="inline-flex">
                          <StatusBadge status={row.status} />
                        </span>
                      </TooltipTrigger>
                      <TooltipContent>
                        {STATUS_HINTS[row.status]}
                      </TooltipContent>
                    </Tooltip>
                  </TableCell>
                  <TableCell className="pr-4 text-right text-muted-foreground">
                    {row.paidAt ? (
                      <span className="inline-flex items-center gap-2">
                        {formatDate(row.paidAt, { locale: "en-GB" })}
                        <a
                          href={row.invoiceUrl}
                          className="text-primary underline-offset-4 hover:underline"
                        >
                          Invoice
                        </a>
                      </span>
                    ) : (
                      <span className="text-muted-foreground/60">
                        {STATUS_HINTS[row.status]}
                      </span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <div className="p-4">
            <EmptyState
              variant="panel"
              icon={Inbox}
              message="Nothing booked yet"
              description={emptyDescription}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
