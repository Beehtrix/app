import type Stripe from "stripe";
import { logger } from "@/lib/logger";
import {
  getPayoutById,
  getPayoutByTransferId,
  updatePayoutStripeFields,
  updatePayoutTransfer,
} from "./db";
import { extractStripeTransferFields } from "./stripe";

export async function handleTransferUpdate(transfer: Stripe.Transfer) {
  const payout = await getPayoutByTransferId(transfer.id);

  if (!payout) {
    const payoutId = transfer.metadata["payout_id"];
    const unlinkedPayout = payoutId ? await getPayoutById(payoutId) : null;

    // Only link a payout that isn't already pointed at a different transfer.
    if (unlinkedPayout && !unlinkedPayout.stripeTransferId) {
      await updatePayoutTransfer(
        unlinkedPayout.id,
        transfer.id,
        extractStripeTransferFields(transfer),
      );
      logger.info(
        { payoutId: unlinkedPayout.id, transferId: transfer.id },
        "Linked transfer to payout via metadata",
      );
      return;
    }

    logger.warn(
      { transferId: transfer.id },
      "Received transfer event for unknown payout",
    );
    return;
  }

  await updatePayoutStripeFields(
    payout.id,
    extractStripeTransferFields(transfer),
  );

  logger.info(
    {
      payoutId: payout.id,
      transferId: transfer.id,
      amount: transfer.amount,
      currency: transfer.currency,
    },
    "Transfer updated",
  );
}
