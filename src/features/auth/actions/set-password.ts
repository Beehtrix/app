"use server";

import { isAPIError } from "better-auth/api";
import { headers } from "next/headers";
import { setPasswordSchema } from "@/features/auth/schema";
import { auth } from "@/lib/auth";
import { logger } from "@/lib/logger";
import { ActionError, sessionActionClient } from "@/lib/safe-action";

export const setPasswordAction = sessionActionClient
  .inputSchema(setPasswordSchema)
  .action(async ({ parsedInput }) => {
    const { password } = parsedInput;

    try {
      await auth.api.setPassword({
        body: {
          newPassword: password,
        },
        headers: await headers(),
      });
    } catch (error: unknown) {
      logger.error({ err: error }, "Failed to set password");
      if (isAPIError(error)) throw new ActionError(error.message);
      throw new ActionError("Something went wrong while setting password");
    }

    logger.info("Password set successfully");
  });
