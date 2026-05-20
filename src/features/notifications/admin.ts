import { emitNotificationToOrganizationOwners } from "@/features/notifications/emit";
import type { EmitNotificationInput } from "@/features/notifications/schema";
import { getPlatform } from "@/features/platform/db";
import { logger } from "@/lib/logger";

export type EmitAdminEventInput = Omit<EmitNotificationInput, "userId">;

/**
 * Emits a notification to owners of the Platform organisation. Logs and
 * returns null if no Platform row exists so callers aren't blocked by a
 * missing admin inbox.
 */
export async function emitAdminEvent(input: EmitAdminEventInput) {
  const platform = await getPlatform();
  if (!platform) {
    logger.warn(
      { input },
      "emitAdminEvent: no Platform row found; skipping admin notification",
    );
    return null;
  }

  return emitNotificationToOrganizationOwners(platform.organizationId, input);
}
