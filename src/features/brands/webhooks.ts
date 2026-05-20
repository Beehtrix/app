import type Stripe from "stripe";
import { logger } from "@/lib/logger";
import { db } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";

/** Sync brand billing fields back from Stripe when an admin edits the Customer in the dashboard. */
export async function handleBrandCustomerUpdated(customer: Stripe.Customer) {
  const brand = await db.brand.findFirst({
    where: { stripeCustomerId: customer.id },
    select: { id: true, billingAddress: true },
  });
  if (!brand) {
    logger.info(
      { customerId: customer.id },
      "customer.updated: no matching brand, ignoring",
    );
    return;
  }

  const address = customer.address ?? null;
  const data: Parameters<typeof db.brand.update>[0]["data"] = {};

  if (typeof customer.email === "string") {
    data.billingEmail = customer.email;
  }

  if (address) {
    data.billingAddress = {
      line1: address.line1 ?? brand.billingAddress?.line1 ?? "",
      line2: address.line2 ?? brand.billingAddress?.line2 ?? null,
      city: address.city ?? brand.billingAddress?.city ?? "",
      state: address.state ?? brand.billingAddress?.state ?? null,
      postalCode: address.postal_code ?? brand.billingAddress?.postalCode ?? "",
      country: address.country ?? brand.billingAddress?.country ?? "",
    };
  }

  // `customer.updated` payload doesn't carry tax ids; re-fetch in case admin changed one.
  try {
    const list = await stripe.customers.listTaxIds(customer.id, { limit: 1 });
    const first = list.data[0];
    data.taxId = first?.value ?? null;
    data.taxIdType = first?.type ?? null;
  } catch (error) {
    logger.warn(
      { error, customerId: customer.id },
      "customer.updated: failed to list tax ids",
    );
  }

  if (Object.keys(data).length === 0) return;

  await db.brand.update({ where: { id: brand.id }, data });
  logger.info(
    { brandId: brand.id, customerId: customer.id, fields: Object.keys(data) },
    "Synced brand from Stripe customer.updated",
  );
}

/** Mirror the customer's first tax id back to the brand row on Stripe tax-id events. */
export async function handleBrandCustomerTaxIdChanged(taxId: Stripe.TaxId) {
  const customerId =
    typeof taxId.customer === "string" ? taxId.customer : taxId.customer?.id;
  if (!customerId) return;

  const brand = await db.brand.findFirst({
    where: { stripeCustomerId: customerId },
    select: { id: true },
  });
  if (!brand) return;

  const list = await stripe.customers.listTaxIds(customerId, { limit: 1 });
  const first = list.data[0];
  await db.brand.update({
    where: { id: brand.id },
    data: {
      taxId: first?.value ?? null,
      taxIdType: first?.type ?? null,
    },
  });
  logger.info(
    { brandId: brand.id, customerId },
    "Synced brand tax id from Stripe customer.tax_id.*",
  );
}
