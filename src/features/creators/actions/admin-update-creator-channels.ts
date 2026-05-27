"use server";

import { z } from "zod";
import { buildChannelUrl } from "@/features/creators/channel-url";
import { channelEntrySchema } from "@/features/creators/schema";
import { db } from "@/lib/prisma";
import { ActionError, adminActionClient } from "@/lib/safe-action";

const updateCreatorChannelsSchema = z.object({
  organizationId: z.string(),
  channels: z.array(channelEntrySchema),
});

export const adminUpdateCreatorChannelsAction = adminActionClient
  .inputSchema(updateCreatorChannelsSchema)
  .action(async ({ parsedInput }) => {
    const { organizationId, channels } = parsedInput;

    const creator = await db.creator.findUnique({
      where: { organizationId },
      include: { channels: { select: { id: true } } },
    });
    if (!creator) {
      throw new ActionError("Creator not found");
    }

    const submittedIds = new Set(channels.flatMap((c) => (c.id ? [c.id] : [])));
    const toDelete = creator.channels.flatMap((c) =>
      submittedIds.has(c.id) ? [] : [c.id],
    );

    const toCreate = channels.filter((c) => !c.id);
    const toUpdate = channels.filter((c): c is typeof c & { id: string } =>
      Boolean(c.id),
    );

    if (toDelete.length) {
      await db.channel.deleteMany({ where: { id: { in: toDelete } } });
    }
    // URL is derived from platform + handle for all platforms with a known
    // pattern. Only "other" allows the client-supplied URL through, since
    // there's nothing canonical to derive.
    const resolveUrl = (c: z.infer<typeof channelEntrySchema>) =>
      buildChannelUrl(c.platform, c.handle) ?? (c.url ? c.url : null);

    await Promise.all(
      toUpdate.map((c) =>
        db.channel.update({
          where: { id: c.id },
          data: {
            platform: c.platform,
            handle: c.handle,
            url: resolveUrl(c),
            followerCount:
              typeof c.followerCount === "number" ? c.followerCount : null,
          },
        }),
      ),
    );
    if (toCreate.length) {
      await db.channel.createMany({
        data: toCreate.map((c) => ({
          creatorId: creator.id,
          platform: c.platform,
          handle: c.handle,
          url: resolveUrl(c),
          followerCount:
            typeof c.followerCount === "number" ? c.followerCount : null,
        })),
      });
    }

    return { success: true };
  });
