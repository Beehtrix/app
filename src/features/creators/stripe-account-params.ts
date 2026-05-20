import type Stripe from "stripe";

export type BuildCreatorAccountCreateParamsInput = {
  country: string;
  email: string;
  organizationId: string;
  organizationName: string;
};

/**
 * Both configurations are attached at create time:
 *   - `merchant` with `card_payments`: required by the Invoicing API gate so
 *     the account can later issue self-billed invoices (even with
 *     `paid_out_of_band: true`).
 *   - `recipient` with `stripe_balance.stripe_transfers`: required to receive
 *     `/v1/transfers` from the platform.
 * `identity.country` must be set at create before `configuration.recipient`
 * can be attached.
 */
export function buildCreatorAccountCreateParams({
  country,
  email,
  organizationId,
  organizationName,
}: BuildCreatorAccountCreateParamsInput): Stripe.V2.Core.AccountCreateParams {
  return {
    contact_email: email,
    display_name: organizationName,
    dashboard: "express",
    identity: {
      country: country.toLowerCase(),
    },
    defaults: {
      responsibilities: {
        fees_collector: "application",
        losses_collector: "application",
      },
    },
    configuration: {
      merchant: {
        capabilities: {
          card_payments: { requested: true },
        },
      },
      recipient: {
        capabilities: {
          stripe_balance: {
            stripe_transfers: { requested: true },
          },
        },
      },
    },
    metadata: {
      organizationId,
    },
  };
}
