"use server";

import { z } from "zod";
import {
  getCreatorByOrganizationId,
  updateCreatorPayoutMode,
} from "@/features/creators/db";
import { ActionError, adminActionClient } from "@/lib/safe-action";

const updateCreatorSettingsSchema = z.object({
  organizationId: z.string(),
  payoutMode: z.enum(["auto", "manual"]),
});

export const adminUpdateCreatorSettingsAction = adminActionClient
  .inputSchema(updateCreatorSettingsSchema)
  .action(async ({ parsedInput }) => {
    const { organizationId, payoutMode } = parsedInput;

    const creator = await getCreatorByOrganizationId(organizationId);
    if (!creator) {
      throw new ActionError("Creator not found");
    }

    await updateCreatorPayoutMode(creator.id, payoutMode);

    return { success: true };
  });
