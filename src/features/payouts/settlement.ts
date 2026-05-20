import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";

/**
 * Reads what Stripe credited on the creator's connected account post-FX.
 * Requires the Transfer to have been created with `expand: ['destination_payment']`.
 * BalanceTransaction is fetched with `stripeAccount` because it lives on the destination account.
 */
export async function readCreatorSettlement({
  transfer,
  stripeAccountId,
}: {
  transfer: Stripe.Transfer;
  stripeAccountId: string;
}): Promise<{
  creatorAmountCents: number;
  creatorCurrency: string;
  exchangeRate: number;
}> {
  const dest = transfer.destination_payment;
  if (!dest || typeof dest === "string") {
    throw new Error(
      `Transfer ${transfer.id} is missing an expanded destination_payment`,
    );
  }
  const creatorCurrency = dest.currency;
  const creatorAmountCents = dest.amount;

  // `exchange_rate` is null when no conversion happened (EUR-account creators).
  const btRef = (
    dest as unknown as {
      balance_transaction?: Stripe.BalanceTransaction | string | null;
    }
  ).balance_transaction;
  let exchangeRate = 1;
  if (typeof btRef === "string") {
    const bt = await stripe.balanceTransactions.retrieve(btRef, undefined, {
      stripeAccount: stripeAccountId,
    });
    exchangeRate = bt.exchange_rate ?? 1;
  } else if (btRef) {
    exchangeRate = btRef.exchange_rate ?? 1;
  }

  return {
    creatorAmountCents,
    creatorCurrency,
    exchangeRate,
  };
}
