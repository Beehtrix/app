"use server";

import { isAPIError } from "better-auth/api";
import { headers } from "next/headers";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { logger } from "@/lib/logger";
import { ActionError, adminActionClient } from "@/lib/safe-action";

const removeMemberSchema = z.object({
  organizationId: z.string(),
  memberId: z.string(),
});

export const adminRemoveMemberAction = adminActionClient
  .inputSchema(removeMemberSchema)
  .action(async ({ parsedInput }) => {
    try {
      await auth.api.removeMember({
        body: {
          organizationId: parsedInput.organizationId,
          memberIdOrEmail: parsedInput.memberId,
        },
        headers: await headers(),
      });
    } catch (error: unknown) {
      logger.error({ err: error }, "Failed to remove member");
      if (isAPIError(error)) throw new ActionError(error.message);
      throw new ActionError("Failed to remove member");
    }

    return { success: true };
  });
