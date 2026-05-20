import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { logger } from "@/lib/logger";
import { stripe } from "@/lib/stripe";

export type StripeWebhookHandler = (event: Stripe.Event) => Promise<void>;

/**
 * Shared Stripe webhook entry point. Owns: signature verification, secret
 * lookup, allowlist enforcement (any event type not in `handlers` returns 400),
 * structured logging, and handler dispatch with error mapping.
 *
 * Each route supplies its own `secretEnvVar` and a map of `event.type` →
 * handler. Acknowledged-but-no-op events (e.g. Stripe Connect's
 * `capability.updated` which we re-derive from `account.updated`) belong in
 * the map as `async () => {}` so they don't fall through to 400.
 */
export async function handleStripeWebhook(
  req: Request,
  opts: {
    secretEnvVar: string;
    handlers: Record<string, StripeWebhookHandler>;
  },
): Promise<Response> {
  const body = await req.text();
  const signature = req.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  const secret = process.env[opts.secretEnvVar];
  if (!secret) {
    logger.error(`${opts.secretEnvVar} is not set`);
    return NextResponse.json(
      { error: "Server misconfigured" },
      { status: 500 },
    );
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, secret);
  } catch (err) {
    logger.error({ err }, "Stripe webhook signature verification failed");
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  logger.info(
    { type: event.type, id: event.id, account: event.account },
    "Stripe webhook received",
  );

  const handler = opts.handlers[event.type];
  if (!handler) {
    logger.warn(
      { type: event.type, id: event.id, account: event.account },
      "Rejecting event type not allowed on this endpoint",
    );
    return NextResponse.json(
      { error: "Event type not allowed on this endpoint" },
      { status: 400 },
    );
  }

  try {
    await handler(event);
  } catch (err) {
    logger.error({ err, type: event.type }, "Webhook handler error");
    return NextResponse.json(
      { error: "Webhook handler failed" },
      { status: 500 },
    );
  }

  return NextResponse.json({ received: true });
}
