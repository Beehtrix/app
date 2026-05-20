import { stripe } from "@/lib/stripe";
import { buildCreatorAccountCreateParams } from "./stripe-account-params";

export const createStripeAccount = async ({
  country,
  email,
  organizationId,
  organizationName,
}: {
  country: string;
  email: string;
  organizationId: string;
  organizationName: string;
}) => {
  return stripe.v2.core.accounts.create(
    buildCreatorAccountCreateParams({
      country,
      email,
      organizationId,
      organizationName,
    }),
  );
};

// v2 retrieve returns a minimal account by default; we need configurations
// (capability statuses) and requirements (outstanding user actions) to derive
// verification and denormalize identity.
const ACCOUNT_INCLUDE = [
  "identity",
  "requirements",
  "configuration.merchant",
  "configuration.recipient",
  "defaults",
] as const;

export const getStripeAccount = async (stripeAccountId: string) => {
  return stripe.v2.core.accounts.retrieve(stripeAccountId, {
    include: [...ACCOUNT_INCLUDE],
  });
};
