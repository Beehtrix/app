import type Stripe from "stripe";
import { handleAccountUpdated } from "@/features/creators/webhooks";
import { handleStripeWebhook } from "@/lib/stripe-webhook";

/**
 * Connect Stripe webhook. Uses its own signing secret
 * (`STRIPE_CONNECT_WEBHOOK_SECRET`), distinct from the platform-account
 * webhook.
 *
 * All three event types re-derive verification state by refetching the full
 * account. `capability.updated`/`person.updated` are NOT no-ops: Stripe fires
 * them independently of `account.updated` and frequently *last* in a sequence,
 * so a capability flipping to `active` in a trailing `capability.updated` would
 * otherwise never update `Creator.stripeVerified`.
 */
export async function POST(req: Request) {
  return handleStripeWebhook(req, {
    secretEnvVar: "STRIPE_CONNECT_WEBHOOK_SECRET",
    handlers: {
      "account.updated": (event) =>
        handleAccountUpdated((event.data.object as Stripe.Account).id),
      "capability.updated": (event) => {
        const capability = event.data.object as Stripe.Capability;
        const accountId =
          typeof capability.account === "string"
            ? capability.account
            : capability.account.id;
        return handleAccountUpdated(accountId);
      },
      "person.updated": (event) =>
        handleAccountUpdated((event.data.object as Stripe.Person).account),
    },
  });
}
