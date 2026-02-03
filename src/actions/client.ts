import {
  createSafeActionClient,
  DEFAULT_SERVER_ERROR_MESSAGE,
} from "next-safe-action";
import { auth } from "@/lib/auth";
import { logger } from "@/lib/logger";

export class ActionError extends Error {}

export const actionClient = createSafeActionClient({
  handleServerError(e) {
    logger.error(e.message);
    if (e instanceof ActionError) {
      return e.message;
    }

    return DEFAULT_SERVER_ERROR_MESSAGE;
  },
});

export const authActionClient = actionClient.use(async ({ next }) => {
  const session = await auth.api.getSession();
  if (!session?.user) {
    throw new ActionError("Unauthorized");
  }
  return next({ ctx: { user: session.user } });
});

export const adminActionClient = actionClient.use(async ({ next }) => {
  const session = await auth.api.getSession();
  if (!session?.user) {
    throw new ActionError("Unauthorized");
  }
  if (session.user?.role !== "ADMIN") {
    throw new ActionError("Unauthorized");
  }
  return next({ ctx: { user: session.user } });
});
