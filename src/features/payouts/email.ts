import { pretty, render } from "@react-email/render";
import { PayoutReleasedEmail } from "@/emails/payout-released-email";
import { getCreatorOwnerEmail } from "@/features/payouts/db";
import { email } from "@/lib/email";
import { formatCurrency } from "@/lib/format";
import { logger } from "@/lib/logger";

/**
 * Sends the "payout released" email in the creator's settlement currency.
 * Falls back to the EUR transfer amount (with a warn log) for legacy payouts missing creator-currency fields.
 */
export async function sendPayoutReleasedEmail({
  creatorId,
  campaignName,
  payoutId,
  creatorAmountCents,
  creatorCurrency,
  fallbackEurAmountCents,
}: {
  creatorId: string;
  campaignName: string;
  payoutId: string;
  creatorAmountCents: number | null;
  creatorCurrency: string | null;
  fallbackEurAmountCents: number;
}) {
  try {
    const creatorEmail = await getCreatorOwnerEmail(creatorId);
    if (!creatorEmail) {
      logger.warn(
        { creatorId, campaignName },
        "Could not find creator email for payout notification",
      );
      return;
    }

    let displayCents: number;
    let displayCurrency: string;
    if (creatorAmountCents != null && creatorCurrency) {
      displayCents = creatorAmountCents;
      displayCurrency = creatorCurrency;
    } else {
      logger.warn(
        { payoutId, creatorId, campaignName },
        "Payout missing creator-currency fields; falling back to EUR transfer amount in email",
      );
      displayCents = fallbackEurAmountCents;
      displayCurrency = "EUR";
    }

    const amount = formatCurrency(displayCents, displayCurrency);

    const html = await pretty(
      await render(PayoutReleasedEmail({ campaignName, amount })),
    );

    await email.send({
      to: creatorEmail,
      subject: `Your payout of ${amount} has been released`,
      html,
    });

    logger.info(
      { creatorEmail, campaignName, displayCents, displayCurrency },
      "Payout released email sent",
    );
  } catch (error) {
    logger.error(
      { error, creatorId, campaignName },
      "Failed to send payout released email",
    );
  }
}
