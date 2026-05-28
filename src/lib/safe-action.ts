import { headers } from "next/headers";
import {
  createSafeActionClient,
  DEFAULT_SERVER_ERROR_MESSAGE,
} from "next-safe-action";
import { auth } from "@/lib/auth";
import { logger } from "@/lib/logger";
import { db } from "@/lib/prisma";

export class ActionError extends Error {}

export const actionClient = createSafeActionClient({
  handleServerError(e) {
    if (e instanceof ActionError) {
      logger.warn({ err: e }, "Action returned ActionError");
      return e.message;
    }

    logger.error({ err: e }, "Unhandled server action error");
    return DEFAULT_SERVER_ERROR_MESSAGE;
  },
});

export const sessionActionClient = actionClient.use(async ({ next }) => {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session?.user) {
    throw new ActionError("Unauthorized");
  }
  return next({ ctx: { user: session.user, session: session.session } });
});

export const adminActionClient = sessionActionClient.use(
  async ({ next, ctx }) => {
    if (ctx.user.role !== "admin") {
      throw new ActionError("Unauthorized");
    }

    const platform = ctx.session.activeOrganizationId
      ? await db.platform.findUnique({
          where: { organizationId: ctx.session.activeOrganizationId },
        })
      : null;

    return next({ ctx: { platform } });
  },
);
