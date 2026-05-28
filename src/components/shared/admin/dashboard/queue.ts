import { Banknote, FileText, type LucideIcon, Wallet } from "lucide-react";
import { stripeDashboardUrl } from "@/config/stripe";
import { formatCurrency } from "@/lib/format";

export type QueueRow = {
  key: string;
  title: string;
  meta: string;
  href: string | null;
  icon: LucideIcon;
  tone: "warning" | "info" | "muted";
};

const USD_CONVERT_THRESHOLD_USD_CENTS = 200_000;
const STRIPE_BALANCE_DASHBOARD_URL = stripeDashboardUrl(
  "/balance/overview?currency=usd&action=currency-conversion",
);

export function getGreeting(date: Date, timeZone: string): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-US", {
      hour: "2-digit",
      hourCycle: "h23",
      timeZone,
    }).format(date),
  );
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export function buildQueue({
  unpaidCount,
  unpaidTotal,
  invoiceCurrency,
  pendingPayoutCount,
  pendingPayoutTotal,
  payoutCurrency,
  payoutOtherCurrencies,
  usdResidualCents,
}: {
  unpaidCount: number;
  unpaidTotal: number;
  invoiceCurrency: string;
  pendingPayoutCount: number;
  pendingPayoutTotal: number;
  payoutCurrency: string;
  payoutOtherCurrencies: number;
  usdResidualCents: number;
}): QueueRow[] {
  return [
    unpaidCount === 0
      ? {
          key: "invoices",
          title: "No unpaid invoices",
          meta: "All invoices are settled.",
          href: null,
          icon: FileText,
          tone: "muted" as const,
        }
      : {
          key: "invoices",
          title: `${formatCurrency(unpaidTotal, invoiceCurrency)} outstanding`,
          meta: `Across ${unpaidCount} unpaid invoice${unpaidCount === 1 ? "" : "s"}`,
          href: "/admin/invoices?status=draft,open",
          icon: FileText,
          tone: "warning" as const,
        },
    pendingPayoutCount === 0
      ? {
          key: "payouts",
          title: "No payouts pending release",
          meta: "Creators are up to date.",
          href: null,
          icon: Banknote,
          tone: "muted" as const,
        }
      : {
          key: "payouts",
          title: `${formatCurrency(pendingPayoutTotal, payoutCurrency)} ready to release`,
          meta:
            payoutOtherCurrencies > 0
              ? `Across ${pendingPayoutCount} pending payout${pendingPayoutCount === 1 ? "" : "s"} (+${payoutOtherCurrencies} other currenc${payoutOtherCurrencies === 1 ? "y" : "ies"})`
              : `Across ${pendingPayoutCount} pending payout${pendingPayoutCount === 1 ? "" : "s"}`,
          href: "/admin/payouts?payoutStatus=pending",
          icon: Banknote,
          tone: "info" as const,
        },
    buildUsdResidualRow(usdResidualCents),
  ];
}

function buildUsdResidualRow(usdCents: number): QueueRow {
  if (usdCents === 0) {
    return {
      key: "usd-residual",
      title: "USD balance is empty",
      meta: "No residual to convert.",
      href: null,
      icon: Wallet,
      tone: "muted",
    };
  }
  const amountLabel = formatCurrency(usdCents, "USD");
  const aboveThreshold = usdCents >= USD_CONVERT_THRESHOLD_USD_CENTS;
  return {
    key: "usd-residual",
    title: `USD balance: ${amountLabel}`,
    meta: aboveThreshold
      ? "Above the convert threshold."
      : "Below the convert threshold.",
    href: STRIPE_BALANCE_DASHBOARD_URL,
    icon: Wallet,
    tone: aboveThreshold ? "info" : "muted",
  };
}
