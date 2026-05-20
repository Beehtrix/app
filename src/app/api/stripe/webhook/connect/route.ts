import type Stripe from "stripe";
import { handleAccountUpdated } from "@/features/creators/webhooks";
import { handleStripeWebhook } from "@/lib/stripe-webhook";

/**
 * Connect Stripe webhook. Uses its own signing secret
 * (`STRIPE_CONNECT_WEBHOOK_SECRET`), distinct from the platform-account
 * webhook. `capability.updated` and `person.updated` are acknowledged as
 * no-ops because we re-derive verification state from `account.updated`,
 * which Stripe fires alongside them.
 */
export async function POST(req: Request) {
  return handleStripeWebhook(req, {
    secretEnvVar: "STRIPE_CONNECT_WEBHOOK_SECRET",
    handlers: {
      "account.updated": (event) =>
        handleAccountUpdated(event.data.object as Stripe.Account),
      "capability.updated": async () => {},
      "person.updated": async () => {},
    },
  });
}
