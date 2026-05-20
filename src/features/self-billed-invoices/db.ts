// See docs/features/self-billed-invoices.md
import { db } from "@/lib/prisma";

export function findSelfBilledInvoiceByPayoutId(payoutId: string) {
  return db.selfBilledInvoice.findUnique({ where: { payoutId } });
}

export type CreateSelfBilledInvoiceInput = {
  stripeInvoiceId: string;
  stripeAccountId: string;
  payoutId: string;
  campaignId: string;
  creatorId: string;
  stripeInvoiceNumber: string | null;
  stripeInvoiceStatus: string | null;
  stripeInvoiceAmount: number | null;
  stripeInvoiceCurrency: string | null;
  stripeInvoiceHostedUrl: string | null;
  stripeInvoicePdf: string | null;
  stripeInvoicePaidAt: Date | null;
};

export function createSelfBilledInvoice(data: CreateSelfBilledInvoiceInput) {
  return db.selfBilledInvoice.create({ data });
}
