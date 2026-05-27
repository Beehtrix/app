"use server";

import { isAPIError } from "better-auth/api";
import { headers } from "next/headers";
import { updateAccountSchema } from "@/features/auth/schema";
import { auth } from "@/lib/auth";
import { logger } from "@/lib/logger";
import { ActionError, sessionActionClient } from "@/lib/safe-action";

export const updateAccountAction = sessionActionClient
  .inputSchema(updateAccountSchema)
  .action(async ({ parsedInput, ctx }) => {
    const { name, email } = parsedInput;

    try {
      if (name !== ctx.user.name) {
        await auth.api.updateUser({
          body: { name },
          headers: await headers(),
        });
      }

      if (email !== ctx.user.email) {
        await auth.api.changeEmail({
          body: { newEmail: email },
          headers: await headers(),
        });
      }
    } catch (error) {
      logger.error({ err: error }, "Failed to update account");
      if (isAPIError(error)) throw new ActionError(error.message);
      throw new ActionError("Failed to update account");
    }

    logger.info("Account updated successfully");
  });
