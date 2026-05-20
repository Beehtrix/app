import Stripe from "stripe";
import type { z } from "zod";
import { countryTaxIdMap } from "@/consts";
import type { addressSchema } from "@/features/brands/schema";
import { logger } from "@/lib/logger";
import { stripe } from "@/lib/stripe";

type BillingAddress = z.infer<typeof addressSchema>;

export async function updateStripeBillingDetails(
  stripeCustomerId: string,
  billingAddress: BillingAddress,
  email?: string | null,
) {
  return stripe.customers.update(stripeCustomerId, {
    address: {
      line1: billingAddress.line1,
      line2: billingAddress.line2 || undefined,
      city: billingAddress.city,
      state: billingAddress.state || undefined,
      postal_code: billingAddress.postalCode,
      country: billingAddress.country,
    },
    ...(email ? { email } : {}),
  });
}

export async function createStripeTaxId(
  stripeCustomerId: string,
  taxId: string,
  country: string,
  taxIdType?: string | null,
) {
  const countryTypes = countryTaxIdMap.get(country);
  const resolvedType = (taxIdType || countryTypes?.[0]) as
    | Stripe.CustomerCreateTaxIdParams.Type
    | undefined;
  if (!resolvedType) {
    if (taxId) {
      logger.warn(`Tax ID provided for unsupported country: ${country}`);
    }
    return null;
  }

  try {
    return await stripe.taxIds.create({
      type: resolvedType,
      value: taxId,
      owner: { type: "customer", customer: stripeCustomerId },
    });
  } catch (error) {
    if (
      error instanceof Stripe.errors.StripeError &&
      (error.code === "tax_id_already_exists" ||
        error.message?.includes("already exists"))
    ) {
      logger.info(
        `Tax ID already exists for customer ${stripeCustomerId}, skipping`,
      );
      return null;
    }
    throw error;
  }
}

/**
 * Detach every existing tax id from a Stripe customer. Stripe tax ids are
 * immutable (`type` + `value` are set at creation), so changing either means
 * deleting the old one before creating a new one.
 */
async function deleteAllStripeTaxIds(stripeCustomerId: string) {
  const list = await stripe.customers.listTaxIds(stripeCustomerId, {
    limit: 100,
  });
  await Promise.all(
    list.data.map((t) =>
      stripe.customers.deleteTaxId(stripeCustomerId, t.id).catch((error) => {
        logger.warn(
          { error, stripeCustomerId, taxIdId: t.id },
          "Failed to delete existing Stripe tax id; continuing",
        );
      }),
    ),
  );
}

/**
 * Sync billing address and tax id to a Stripe customer.
 *
 * The tax id sync is conditional: it only runs when `taxIdChanged` is true
 * (caller compares against the persisted brand row). On a change we delete
 * every existing tax id on the customer first, then create the new one — this
 * keeps the brand row and Stripe customer in sync even when the type changes
 * (e.g. `eu_vat` → `gb_vat`).
 */
export async function syncBillingToStripe(
  stripeCustomerId: string,
  billingAddress: BillingAddress,
  taxId?: string | null,
  email?: string | null,
  taxIdType?: string | null,
  taxIdChanged = true,
) {
  await updateStripeBillingDetails(stripeCustomerId, billingAddress, email);

  if (!taxIdChanged) return;

  await deleteAllStripeTaxIds(stripeCustomerId);
  if (taxId) {
    await createStripeTaxId(
      stripeCustomerId,
      taxId,
      billingAddress.country,
      taxIdType,
    );
  }
}
