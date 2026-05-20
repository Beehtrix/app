"use server";

import { issueSelfBilledInvoice } from "@/features/self-billed-invoices/issue-self-billed-invoice";
import { setPayoutSelfBillingStatus } from "@/features/payouts/db";
import { retrySelfBilledInvoiceSchema } from "@/features/payouts/schema";
import { tagTransferWithSelfBilledInvoice } from "@/features/payouts/stripe";
import { getPlatform } from "@/features/platform/db";
import { logger } from "@/lib/logger";
import { db } from "@/lib/prisma";
import { ActionError, adminActionClient } from "@/lib/safe-action";

// See docs/features/self-billed-invoices.md § Failure recovery

/**
 * Retry self-billed invoice issuance for a payout whose Transfer succeeded but invoice step failed.
 * Requires `selfBillingStatus === "failed"` and `stripeTransferId` set.
 */
export const adminRetrySelfBilledInvoiceAction = adminActionClient
  .inputSchema(retrySelfBilledInvoiceSchema)
  .action(async ({ parsedInput }) => {
    const { payoutId } = parsedInput;

    const payout = await db.payout.findUnique({
      where: { id: payoutId },
      include: {
        lineItem: {
          include: { creator: { include: { organization: true } } },
        },
        campaign: true,
        selfBilledInvoice: true,
      },
    });

    if (!payout) {
      throw new ActionError("Payout not found");
    }
    if (!payout.stripeTransferId) {
      throw new ActionError(
        "Cannot retry: this payout has no successful Transfer yet",
      );
    }
    if (payout.selfBillingStatus !== "failed") {
      throw new ActionError(
        `Cannot retry: self-billing status is "${payout.selfBillingStatus}", not "failed"`,
      );
    }

    const creator = payout.lineItem?.creator;
    if (!creator?.stripeAccountId) {
      throw new ActionError("Creator does not have a Stripe account connected");
    }
    const lineItem = payout.lineItem;
    if (!lineItem) {
      throw new ActionError("Payout has no associated line item");
    }
    if (payout.creatorCurrencyAmount == null || !payout.creatorCurrency) {
      throw new ActionError(
        "Creator-side settlement amount/currency is missing on this payout. Cannot denominate the self-billed invoice. Backfill from the Stripe Transfer's destination_payment and retry.",
      );
    }

    // Defensive: if a previous attempt persisted the invoice but failed to flip the status, reconcile and exit.
    if (payout.selfBilledInvoice) {
      await setPayoutSelfBillingStatus(payout.id, "issued");
      logger.info(
        { payoutId },
        "Retry: SelfBilledInvoice already existed; reconciled status to issued",
      );
      return { payoutId, status: "issued" as const };
    }

    const platform = await getPlatform();
    if (!platform) {
      throw new ActionError(
        "Platform settings missing. Cannot issue self-billed invoice",
      );
    }

    // Bump the attempt counter BEFORE calling Stripe so new idempotency keys escape
    // Stripe's 24h cache. Persisted so keys remain stable across crashes within an attempt.
    const bumped = await db.payout.update({
      where: { id: payout.id },
      data: { selfBillingAttempt: { increment: 1 } },
      select: { selfBillingAttempt: true },
    });

    try {
      const { stripeInvoiceId } = await issueSelfBilledInvoice({
        payout: {
          id: payout.id,
          selfBillingAttempt: bumped.selfBillingAttempt,
        },
        campaign: {
          id: payout.campaign.id,
          referenceId: payout.campaign.referenceId,
          name: payout.campaign.name,
        },
        creator: {
          id: creator.id,
          stripeAccountId: creator.stripeAccountId,
          stripeBuyerCustomerId: creator.stripeBuyerCustomerId,
          taxId: creator.taxId,
          taxCountry: creator.taxCountry,
        },
        lineItem: {
          description: lineItem.description,
          amountCents: payout.creatorCurrencyAmount,
          currency: payout.creatorCurrency,
        },
        platform: {
          legalName: platform.legalName,
          contactEmail: platform.contactEmail,
          taxId: platform.taxId,
          taxIdType: platform.taxIdType,
          address: platform.address ?? null,
        },
      });
      await setPayoutSelfBillingStatus(payout.id, "issued");
      try {
        await tagTransferWithSelfBilledInvoice({
          transferId: payout.stripeTransferId,
          stripeInvoiceId,
          stripeAccountId: creator.stripeAccountId,
        });
      } catch (error) {
        logger.error(
          {
            error,
            payoutId,
            transferId: payout.stripeTransferId,
            stripeInvoiceId,
          },
          "Retry: failed to tag Stripe Transfer with self-billed invoice metadata",
        );
      }
      logger.info(
        { payoutId, transferId: payout.stripeTransferId },
        "Retry: self-billed invoice issued successfully",
      );
      return { payoutId, status: "issued" as const };
    } catch (error) {
      logger.error(
        { error, payoutId, transferId: payout.stripeTransferId },
        "Retry: self-billed invoice issuance failed again",
      );
      // Leave status as "failed" so the row remains retryable.
      throw new ActionError(
        "Retry failed: the self-billed invoice could not be issued. Check Stripe and try again.",
      );
    }
  });
