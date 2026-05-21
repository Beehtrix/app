"use server";

import { z } from "zod";
import {
  getOrganizationById,
  updateOrganization,
} from "@/features/admins/db";
import { ActionError, adminActionClient } from "@/lib/safe-action";

const updateOrganizationSchema = z.object({
  id: z.string(),
  name: z.string().min(2, "Name must be at least 2 characters"),
});

export const adminUpdateOrganizationAction = adminActionClient
  .inputSchema(updateOrganizationSchema)
  .action(async ({ parsedInput }) => {
    const existing = await getOrganizationById(parsedInput.id);

    if (!existing) {
      throw new ActionError("Organization not found");
    }

    const updated = await updateOrganization(parsedInput.id, {
      name: parsedInput.name,
    });

    return updated;
  });
