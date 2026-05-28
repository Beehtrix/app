import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { DetailRow } from "@/components/shared/admin/shared/detail-row";
import { SectionShell } from "@/components/shared/admin/shared/section-shell";
import type { toEnrichedInvoice } from "@/features/invoices/db";
import type { InvoiceDisplay } from "@/features/invoices/display";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format";

type EnrichedInvoice = Awaited<ReturnType<typeof toEnrichedInvoice>>;

export type PayoutSummary = {
  count: number;
  releasedCount: number;
  pendingCount: number;
  pendingTotal: number;
};

export function InvoiceDetailBody({
  invoice,
  display,
  payouts,
  locale,
}: {
  invoice: EnrichedInvoice;
  display: InvoiceDisplay;
  payouts: PayoutSummary;
  locale: string;
}) {
  return (
    <div className="space-y-8">
      <SectionShell
        title="Invoice"
        description={
          invoice.description || "Issued to the brand for this campaign."
        }
      >
        <dl className="divide-y divide-border/60 rounded-lg border bg-card/50 text-sm">
          <DetailRow label="Amount">
            <div className="flex flex-col items-end leading-tight">
              <span
                className={
                  display.isMoneyPrimary
                    ? "font-mono tabular-nums font-medium"
                    : "font-medium"
                }
              >
                {display.primary}
              </span>
              {display.secondary && (
                <span className="text-xs text-muted-foreground">
                  {display.secondary}
                </span>
              )}
            </div>
          </DetailRow>
          <DetailRow label="Created">
            <span>{formatDate(invoice.createdAt, { locale })}</span>
          </DetailRow>
          {invoice.dueDate && (
            <DetailRow label="Due">
              <span>{formatDate(invoice.dueDate, { locale })}</span>
            </DetailRow>
          )}
          {invoice.paidAt && (
            <DetailRow label="Paid">
              <span>{formatDateTime(invoice.paidAt, { locale })}</span>
            </DetailRow>
          )}
        </dl>
      </SectionShell>

      <SectionShell
        title="Creator payouts"
        description="Released from this invoice. Manage them in Payouts."
      >
        {payouts.count === 0 ? (
          <div className="rounded-lg border bg-card/50 px-4 py-3 text-sm text-muted-foreground">
            No payouts linked to this campaign.
          </div>
        ) : (
          <Link
            href={`/admin/payouts?campaign=${encodeURIComponent(invoice.campaign.name)}`}
            className="group flex items-center justify-between gap-4 rounded-lg border bg-card/50 px-4 py-3 text-sm transition-colors hover:bg-muted/40"
          >
            <div className="flex items-center gap-3">
              <span className="font-medium">
                {payouts.count} {payouts.count === 1 ? "payout" : "payouts"}
              </span>
              <span className="text-muted-foreground">
                {payouts.pendingCount > 0
                  ? `${payouts.pendingCount} pending · ${payouts.releasedCount} released`
                  : "all released"}
              </span>
            </div>
            <div className="flex items-center gap-3 text-muted-foreground">
              {payouts.pendingCount > 0 && (
                <span className="font-mono tabular-nums">
                  {formatCurrency(payouts.pendingTotal, invoice.currency)}{" "}
                  pending
                </span>
              )}
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </div>
          </Link>
        )}
      </SectionShell>
    </div>
  );
}
