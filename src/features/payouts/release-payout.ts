import { issueSelfBilledInvoice } from "@/features/self-billed-invoices/issue";
import { ensurePlatformBuyerCustomer } from "@/features/creators/buyer-customer";
import { getCreatorStripeAccount } from "@/features/creators/stripe-account";
import { creatorPayoutEligibility } from "@/features/payouts/eligibility";
import { emitAdminEvent } from "@/features/notifications/admin";
import {
  setPayoutSelfBillingStatus,
  updatePayoutTransfer,
} from "@/features/payouts/db";
import { sendPayoutReleasedEmail } from "@/features/payouts/email";
import {
  readCreatorSettlement,
  resolveBrandSideSettlement,
} from "@/features/payouts/settlement";
import {
  createStripeTransfer,
  extractStripeTransferFields,
  tagTransferWithSelfBilledInvoice,
} from "@/features/payouts/stripe";
import { getPlatform } from "@/features/platform/db";
import { describeStripeFailure, stripeRequestRef } from "@/lib/action-errors";
import { logger } from "@/lib/logger";
import { db } from "@/lib/prisma";
import { stripeIdempotencyKey } from "@/lib/stripe-idempotency";

function isStripeError(e: unknown): e is { type: string } {
  return (
    typeof e === "object" &&
    e !== null &&
    "type" in e &&
    typeof (e as { type: unknown }).type === "string" &&
    (e as { type: string }).type.startsWith("Stripe")
  );
}

// See docs/features/payouts.md and docs/features/self-billed-invoices.md

/**
 * `released` means the Stripe Transfer succeeded. Issuance is best-effort:
 * a Transfer-success / issuance-failure surfaces as `issuance_failed` with `selfBillingStatus = "failed"`.
 */
export type ReleasePayoutResult =
  | {
      kind: "released";
      payoutId: string;
      transferId: string;
      amountCents: number;
    }
  | {
      kind: "deferred";
      payoutId: string;
      reason: string;
    }
  | {
      kind: "ineligible";
      payoutId: string;
      reason: string;
    }
  | {
      kind: "already_released";
      payoutId: string;
      transferId: string;
    }
  | {
      kind: "issuance_failed";
      payoutId: string;
      transferId: string;
      reason: string;
    }
  | {
      kind: "transfer_failed";
      payoutId: string;
      reason: string;
    };

type LoadedPayout = Awaited<ReturnType<typeof loadPayoutRow>>;
type Eligible = { kind: "continue"; payout: NonNullable<LoadedPayout> };
type Prepared = {
  kind: "continue";
  payout: NonNullable<LoadedPayout>;
  eurAmountCents: number;
  brandToEurFxRate: number;
  sourceTransactionId: string | null;
};
type Transferred = {
  payout: NonNullable<LoadedPayout>;
  transferId: string;
  eurAmountCents: number | null;
  creatorAmountCents: number | null;
  creatorCurrency: string | null;
};

/**
 * Shared payout-release flow used by manual and auto-mode paths.
 * Per-line EUR is computed as `round(eurReceived * lineItemBrandAmount / brandInvoiceTotal)`.
 * `source_transaction` is only set for card-paid brand invoices; ACH/SEPA defer until settlement.
 * Idempotency: every Stripe call uses a `payoutId`-derived key.
 */
export async function releasePayout({
  payoutId,
}: {
  payoutId: string;
}): Promise<ReleasePayoutResult> {
  const loaded = await load(payoutId);
  if (loaded.kind !== "continue") return loaded;

  const checked = checkPreconditions(loaded);
  if (checked.kind !== "continue") return checked;

  const eligible = await checkEligibility(checked);
  if (eligible.kind !== "continue") return eligible;

  let transferred: Transferred;
  if (eligible.payout.stripeTransferId) {
    transferred = {
      payout: eligible.payout,
      transferId: eligible.payout.stripeTransferId,
      eurAmountCents: null,
      creatorAmountCents: eligible.payout.creatorCurrencyAmount,
      creatorCurrency: eligible.payout.creatorCurrency,
    };
  } else {
    const prepared = await prepareTransfer(eligible);
    if (prepared.kind !== "continue") return prepared;
    const executed = await executeTransfer(prepared);
    if ("kind" in executed) return executed;
    transferred = executed;
  }

  const issued = await issueInvoice(transferred);
  if (issued.kind !== "continue") return issued;

  await notify(transferred);

  return {
    kind: "released",
    payoutId: transferred.payout.id,
    transferId: transferred.transferId,
    amountCents: transferred.payout.lineItem!.amount,
  };
}

function loadPayoutRow(payoutId: string) {
  return db.payout.findUnique({
    where: { id: payoutId },
    include: {
      lineItem: {
        include: { creator: { include: { organization: true } } },
      },
      campaign: true,
      selfBilledInvoice: true,
    },
  });
}

async function load(payoutId: string): Promise<Eligible | ReleasePayoutResult> {
  const payout = await loadPayoutRow(payoutId);
  if (!payout) {
    return { kind: "ineligible", payoutId, reason: "Payout not found" };
  }
  if (payout.stripeTransferId && payout.selfBilledInvoice) {
    return {
      kind: "already_released",
      payoutId,
      transferId: payout.stripeTransferId,
    };
  }
  return { kind: "continue", payout };
}

function checkPreconditions(loaded: Eligible): Eligible | ReleasePayoutResult {
  const { payout } = loaded;
  if (payout.campaign.status !== "completed") {
    return {
      kind: "deferred",
      payoutId: payout.id,
      reason:
        "Campaign must be marked as completed before payouts can be released",
    };
  }
  if (!payout.lineItem) {
    return {
      kind: "ineligible",
      payoutId: payout.id,
      reason: "Payout has no associated line item",
    };
  }
  if (!payout.lineItem.creator?.stripeAccountId) {
    return {
      kind: "ineligible",
      payoutId: payout.id,
      reason: "Creator does not have a Stripe account connected",
    };
  }
  if (payout.lineItem.amount <= 0) {
    return {
      kind: "ineligible",
      payoutId: payout.id,
      reason: "Payout amount must be greater than zero",
    };
  }
  return loaded;
}

async function checkEligibility(
  checked: Eligible,
): Promise<Eligible | ReleasePayoutResult> {
  const { payout } = checked;
  const creator = payout.lineItem!.creator!;
  const stripeAccountId = creator.stripeAccountId!;

  let stripeAccount: Awaited<ReturnType<typeof getCreatorStripeAccount>>;
  try {
    stripeAccount = await getCreatorStripeAccount(stripeAccountId);
  } catch (error) {
    logger.error(
      { error, payoutId: payout.id, creatorId: creator.id },
      "Failed to verify creator Stripe account",
    );
    return {
      kind: "ineligible",
      payoutId: payout.id,
      reason: `Could not verify creator "${creator.organization.name}" on Stripe`,
    };
  }

  const verdict = creatorPayoutEligibility({ creator, stripeAccount });
  if (!verdict.eligible) {
    return {
      kind: "ineligible",
      payoutId: payout.id,
      reason: verdict.reason,
    };
  }

  return checked;
}

async function prepareTransfer(
  eligible: Eligible,
): Promise<Prepared | ReleasePayoutResult> {
  const { payout } = eligible;
  const brandCurrency = payout.currency || payout.campaign.currency || "EUR";

  const settlement = await resolveBrandSideSettlement({
    payoutId: payout.id,
    campaignId: payout.campaignId,
    brandCurrency,
    lineItemBrandAmountCents: payout.lineItem!.amount,
  });
  if (settlement.kind !== "resolved") {
    return {
      kind: settlement.kind,
      payoutId: payout.id,
      reason: settlement.reason,
    };
  }

  return {
    kind: "continue",
    payout,
    eurAmountCents: settlement.eurAmountCents,
    brandToEurFxRate: settlement.brandToEurFxRate,
    sourceTransactionId: settlement.sourceTransactionId,
  };
}

async function executeTransfer(
  prepared: Prepared,
): Promise<
  Transferred | Extract<ReleasePayoutResult, { kind: "transfer_failed" }>
> {
  const { payout, eurAmountCents, brandToEurFxRate, sourceTransactionId } =
    prepared;
  const creator = payout.lineItem!.creator!;
  const stripeAccountId = creator.stripeAccountId!;

  let transfer: Awaited<ReturnType<typeof createStripeTransfer>>;
  try {
    transfer = await createStripeTransfer({
      eurAmountCents,
      stripeAccountId,
      campaignId: payout.campaignId,
      payoutId: payout.id,
      sourceTransactionId,
      idempotencyKey: stripeIdempotencyKey("payout", payout.id),
    });
  } catch (error) {
    if (!isStripeError(error)) throw error;
    const ref = stripeRequestRef(error);
    const mapped = describeStripeFailure(error);
    logger.error(
      { error, ref, payoutId: payout.id, eurAmountCents, stripeAccountId },
      "Stripe Transfer creation failed",
    );
    return {
      kind: "transfer_failed",
      payoutId: payout.id,
      reason:
        mapped ??
        `Stripe Transfer creation failed. Contact support with reference ${ref}.`,
    };
  }

  let creatorAmountCents: number | null = null;
  let creatorCurrency: string | null = null;
  try {
    const settlement = await readCreatorSettlement({
      transfer,
      stripeAccountId,
    });
    creatorAmountCents = settlement.creatorAmountCents;
    creatorCurrency = settlement.creatorCurrency;
  } catch (error) {
    // Non-fatal: Transfer already succeeded, admins can backfill creator-currency fields later.
    logger.warn(
      { error, payoutId: payout.id, transferId: transfer.id },
      "Could not read creator settlement after successful Transfer",
    );
  }

  await updatePayoutTransfer(
    payout.id,
    transfer.id,
    extractStripeTransferFields(transfer),
    {
      brandToEurFxRate,
      creatorCurrency,
      creatorCurrencyAmount: creatorAmountCents,
    },
  );

  return {
    payout,
    transferId: transfer.id,
    eurAmountCents,
    creatorAmountCents,
    creatorCurrency,
  };
}

async function issueInvoice(
  transferred: Transferred,
): Promise<{ kind: "continue" } | ReleasePayoutResult> {
  const { payout, transferId, creatorAmountCents, creatorCurrency } =
    transferred;

  if (payout.selfBilledInvoice) {
    await setPayoutSelfBillingStatus(payout.id, "issued");
    return { kind: "continue" };
  }

  // Self-billed invoice is denominated in the creator's settlement currency.
  if (creatorAmountCents == null || !creatorCurrency) {
    return markIssuanceFailed(
      payout,
      transferId,
      "Creator-side settlement amount/currency unknown",
      "Creator-side settlement amount/currency unknown. Cannot denominate the self-billed invoice",
    );
  }

  const platform = await getPlatform();
  if (!platform) {
    return markIssuanceFailed(
      payout,
      transferId,
      "Platform settings missing",
      "Platform settings missing. Cannot issue self-billed invoice",
    );
  }

  const creator = payout.lineItem!.creator!;
  const lineItem = payout.lineItem!;

  try {
    const buyerCustomerId = await ensurePlatformBuyerCustomer({
      creator: {
        id: creator.id,
        stripeAccountId: creator.stripeAccountId,
        stripeBuyerCustomerId: creator.stripeBuyerCustomerId,
      },
      platform: {
        legalName: platform.legalName,
        contactEmail: platform.contactEmail,
        taxId: platform.taxId,
        taxIdType: platform.taxIdType,
        address: platform.address ?? null,
      },
    });
    const { stripeInvoiceId } = await issueSelfBilledInvoice({
      payout: {
        id: payout.id,
      },
      campaign: {
        id: payout.campaign.id,
        referenceId: payout.campaign.referenceId,
        name: payout.campaign.name,
      },
      creator: {
        id: creator.id,
        stripeAccountId: creator.stripeAccountId!,
        taxId: creator.taxId,
        taxCountry: creator.taxCountry,
      },
      lineItem: {
        description: lineItem.description,
        amountCents: creatorAmountCents,
        currency: creatorCurrency,
      },
      buyerCustomerId,
    });
    await setPayoutSelfBillingStatus(payout.id, "issued");
    // Tagging is for accounting only; failure must not roll back the issued invoice.
    try {
      await tagTransferWithSelfBilledInvoice({
        transferId,
        stripeInvoiceId,
        stripeAccountId: creator.stripeAccountId!,
      });
    } catch (error) {
      logger.error(
        { error, payoutId: payout.id, transferId, stripeInvoiceId },
        "Failed to tag Stripe Transfer with self-billed invoice metadata",
      );
    }
    return { kind: "continue" };
  } catch (error) {
    logger.error(
      { error, payoutId: payout.id, transferId },
      "Self-billed invoice issuance failed after successful Transfer",
    );
    return markIssuanceFailed(
      payout,
      transferId,
      "Self-billed invoice issuance failed",
      "Transfer succeeded but the self-billed invoice could not be issued. The payout is marked retryable.",
    );
  }
}

async function markIssuanceFailed(
  payout: NonNullable<LoadedPayout>,
  transferId: string,
  adminReason: string,
  resultReason: string,
): Promise<ReleasePayoutResult> {
  await setPayoutSelfBillingStatus(payout.id, "failed");
  await emitAdminEvent({
    type: "self_billing_failed",
    title: `Self-billed invoice issuance failed for ${payout.campaign.name}`,
    body: `${adminReason}. The Transfer succeeded; the payout is marked retryable.`,
    entity: "payout",
    entityId: payout.id,
  });
  return {
    kind: "issuance_failed",
    payoutId: payout.id,
    transferId,
    reason: resultReason,
  };
}

async function notify(transferred: Transferred): Promise<void> {
  const {
    payout,
    transferId,
    eurAmountCents,
    creatorAmountCents,
    creatorCurrency,
  } = transferred;
  const creator = payout.lineItem!.creator!;
  const lineItemAmount = payout.lineItem!.amount;
  const brandCurrency = (
    payout.currency ||
    payout.campaign.currency ||
    "EUR"
  ).toUpperCase();

  logger.info(
    {
      payoutId: payout.id,
      transferId,
      campaignId: payout.campaignId,
      creatorId: creator.id,
      amountCents: lineItemAmount,
      brandCurrency,
      eurAmountCents,
      creatorCurrency,
      creatorAmountCents,
    },
    "Payout released to creator",
  );

  await sendPayoutReleasedEmail({
    creatorId: creator.id,
    campaignName: payout.campaign.name,
    payoutId: payout.id,
    creatorAmountCents,
    creatorCurrency,
    fallbackEurAmountCents:
      eurAmountCents ?? payout.stripeTransferAmount ?? lineItemAmount,
  });
}

/**
 * Auto-mode bulk trigger: releases every pending payout for the campaign whose creator is on `payoutMode: "auto"`.
 * Failures are logged but never thrown so one bad payout doesn't block the rest.
 */
export async function releaseAutoPayoutsForCampaign(
  campaignId: string,
): Promise<ReleasePayoutResult[]> {
  const payouts = await db.payout.findMany({
    where: { campaignId, stripeTransferId: null },
    include: {
      lineItem: {
        select: {
          id: true,
          creator: { select: { id: true, payoutMode: true } },
        },
      },
    },
  });

  if (payouts.length === 0) {
    logger.info({ campaignId }, "No pending payouts to auto-release");
    return [];
  }

  const results: ReleasePayoutResult[] = [];
  for (const payout of payouts) {
    const creator = payout.lineItem?.creator;
    if (!creator) {
      logger.warn(
        { payoutId: payout.id },
        "Skipping payout: no creator on line item",
      );
      continue;
    }
    if (creator.payoutMode !== "auto") {
      logger.info(
        { payoutId: payout.id, creatorId: creator.id },
        "Skipping payout: creator payoutMode is manual",
      );
      continue;
    }

    try {
      const result = await releasePayout({ payoutId: payout.id });
      results.push(result);
      logAutoReleaseResult(result, campaignId);
    } catch (error) {
      logger.error(
        { error, payoutId: payout.id, campaignId },
        "Auto-release threw unexpectedly; continuing with remaining payouts",
      );
    }
  }
  return results;
}

function logAutoReleaseResult(result: ReleasePayoutResult, campaignId: string) {
  switch (result.kind) {
    case "released":
      logger.info(
        {
          payoutId: result.payoutId,
          transferId: result.transferId,
          campaignId,
        },
        "Automatic payout released to creator",
      );
      break;
    case "already_released":
      logger.info(
        { payoutId: result.payoutId },
        "Auto-release skipped: payout already released",
      );
      break;
    case "deferred":
      logger.info(
        { payoutId: result.payoutId, reason: result.reason },
        "Auto-release deferred",
      );
      break;
    case "ineligible":
      logger.warn(
        { payoutId: result.payoutId, reason: result.reason },
        "Auto-release skipped: payout ineligible",
      );
      break;
    case "issuance_failed":
      logger.error(
        {
          payoutId: result.payoutId,
          transferId: result.transferId,
          reason: result.reason,
        },
        "Auto-release: Transfer succeeded but self-billed invoice issuance failed",
      );
      break;
    case "transfer_failed":
      logger.error(
        { payoutId: result.payoutId, reason: result.reason },
        "Auto-release: Stripe Transfer creation failed",
      );
      break;
  }
}
