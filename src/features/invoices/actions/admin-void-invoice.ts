"use server";

import { z } from "zod";
import {
  getInvoiceById,
  updateInvoiceStripeFields,
} from "@/features/invoices/db";
import { extractStripeInvoiceFields } from "@/features/invoices/stripe";
import { logger } from "@/lib/logger";
import { ActionError, adminActionClient } from "@/lib/safe-action";
import { stripe } from "@/lib/stripe";
import { stripeIdempotencyKey } from "@/lib/stripe-idempotency";

const schema = z.object({ invoiceId: z.string().min(1) });

const VOIDABLE_STATUSES = ["open", "uncollectible"] as const;

export const adminVoidInvoiceAction = adminActionClient
  .inputSchema(schema)
  .action(async ({ parsedInput: { invoiceId } }) => {
    const invoice = await getInvoiceById(invoiceId);
    if (!invoice) throw new ActionError("Invoice not found");
    if (
      !invoice.stripeInvoiceStatus ||
      !(VOIDABLE_STATUSES as readonly string[]).includes(
        invoice.stripeInvoiceStatus,
      )
    ) {
      throw new ActionError(
        "Only open or uncollectible invoices can be voided",
      );
    }

    const idem = stripeIdempotencyKey("invoice", invoiceId, {
      step: "admin-void",
    });
    const voided = await stripe.invoices.voidInvoice(
      invoice.stripeInvoiceId,
      {},
      { idempotencyKey: idem },
    );

    await updateInvoiceStripeFields(
      invoiceId,
      extractStripeInvoiceFields(voided),
    );

    logger.info({ invoiceId }, "Invoice voided by admin");
    return { ok: true };
  });
