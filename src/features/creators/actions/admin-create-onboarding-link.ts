"use server";

import { z } from "zod";
import { requireAppUrl } from "@/config/app";
import { createStripeAccountOnboardingLink } from "@/features/creators/stripe";
import { logger } from "@/lib/logger";
import { db } from "@/lib/prisma";
import { ActionError, adminActionClient } from "@/lib/safe-action";

const adminCreateOnboardingLinkSchema = z.object({
  creatorId: z.string(),
});

export const adminCreateOnboardingLinkAction = adminActionClient
  .inputSchema(adminCreateOnboardingLinkSchema)
  .action(async ({ parsedInput }) => {
    const { creatorId } = parsedInput;

    const creator = await db.creator.findUnique({
      where: { id: creatorId },
    });

    if (!creator) {
      throw new ActionError("Creator not found");
    }

    const stripeAccountId = creator.stripeAccountId;

    if (!stripeAccountId) {
      throw new ActionError("No Stripe account found");
    }

    try {
      const baseUrl = requireAppUrl();
      const accountLink = await createStripeAccountOnboardingLink({
        stripeAccountId,
        returnUrl: `${baseUrl}/stripe/return`,
        refreshUrl: `${baseUrl}/stripe/refresh`,
      });

      return { url: accountLink.url };
    } catch (error) {
      logger.error(
        { error, creatorId },
        "Failed to create Stripe onboarding link (admin)",
      );
      throw new ActionError("Failed to create onboarding link");
    }
  });
