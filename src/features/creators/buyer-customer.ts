import { stripeIdempotencyKey } from "@/lib/stripe-idempotency";
import { setCreatorStripeBuyerCustomerId } from "./db";
import {
  type BuyerCustomerProfile,
  createBuyerCustomer,
  updateBuyerCustomerEmail,
} from "./stripe";

type Creator = {
  id: string;
  stripeAccountId: string | null;
  stripeBuyerCustomerId: string | null;
};

type Platform = {
  legalName: string;
  contactEmail: string | null;
  taxId: string | null;
  taxIdType: string | null;
  address: BuyerCustomerProfile["address"];
};

/**
 * Returns the connected-account Customer id that represents Eggflame-the-platform
 * as the buyer on this creator's account. Created lazily on first use and cached
 * on `Creator.stripeBuyerCustomerId`. Idempotency keyed on creatorId so a retry
 * across any caller (payout release, admin retry, future flows) replays the
 * same Stripe Customer.
 */
export async function ensurePlatformBuyerCustomer({
  creator,
  platform,
}: {
  creator: Creator;
  platform: Platform;
}): Promise<string> {
  if (!creator.stripeAccountId) {
    throw new Error(
      `Cannot ensure platform buyer customer: creator ${creator.id} has no stripeAccountId`,
    );
  }
  if (!platform.contactEmail) {
    throw new Error(
      "Cannot ensure platform buyer customer: Platform.contactEmail is not set. Configure it in Admin → Settings. Stripe requires the buyer customer to have an email before invoices can be issued.",
    );
  }

  if (creator.stripeBuyerCustomerId) {
    // The cached customer may pre-date the contactEmail requirement;
    // ensure the email is set every time so retries against pre-existing
    // customers don't get rejected with "Missing email".
    await updateBuyerCustomerEmail({
      stripeAccountId: creator.stripeAccountId,
      customerId: creator.stripeBuyerCustomerId,
      email: platform.contactEmail,
    });
    return creator.stripeBuyerCustomerId;
  }

  const customer = await createBuyerCustomer({
    stripeAccountId: creator.stripeAccountId,
    platform: {
      legalName: platform.legalName,
      contactEmail: platform.contactEmail,
      taxId: platform.taxId,
      taxIdType: platform.taxIdType,
      address: platform.address,
    },
    idempotencyKey: stripeIdempotencyKey("creator", creator.id, {
      step: "buyer-customer",
    }),
  });

  await setCreatorStripeBuyerCustomerId(creator.id, customer.id);
  return customer.id;
}
