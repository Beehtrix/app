import type { Organization } from "@/generated/prisma/client";
import { db } from "@/lib/prisma";

export type OrganizationType = "brand" | "creator" | "platform";

export const getOrganizationBySlug = async (slug: string) => {
  return await db.organization.findUnique({ where: { slug } });
};

export const getOrganizationById = async (id: string) => {
  return await db.organization.findUnique({ where: { id } });
};

export const createOrganization = async ({
  name,
  slug,
}: {
  name: string;
  slug: string;
}) => {
  return await db.organization.create({
    data: { name, slug, createdAt: new Date() },
  });
};

export const updateOrganization = async (
  id: string,
  data: Partial<Omit<Organization, "id" | "createdAt">>,
) => {
  return await db.organization.update({ where: { id }, data });
};

/**
 * Cascade-deletes an organisation and its domain subtype rows in one
 * transaction. Brands drop their campaigns first; the eligibility gate
 * (`canDeleteOrganization`) must have already cleared invoices/payouts.
 */
export const deleteOrganizationCascade = async (params: {
  organizationId: string;
  brandId?: string;
  creatorId?: string;
}) => {
  await db.$transaction(async (tx) => {
    if (params.brandId) {
      await tx.campaign.deleteMany({ where: { brandId: params.brandId } });
      await tx.brand.delete({ where: { id: params.brandId } });
    }
    if (params.creatorId) {
      await tx.creator.delete({ where: { id: params.creatorId } });
    }
    await tx.organization.delete({ where: { id: params.organizationId } });
  });
};

export const canDeleteOrganization = async (
  id: string,
): Promise<{ success: boolean; message: string }> => {
  const [brand, creator] = await Promise.all([
    db.brand.findUnique({ where: { organizationId: id } }),
    db.creator.findUnique({ where: { organizationId: id } }),
  ]);

  if (brand) {
    const activeCampaigns = await db.campaign.count({
      where: {
        brandId: brand.id,
        status: { in: ["active", "completed"] },
      },
    });
    if (activeCampaigns > 0) {
      return {
        success: false,
        message: `Has ${activeCampaigns} active/completed campaign${activeCampaigns !== 1 ? "s" : ""}`,
      };
    }

    const invoiceCount = await db.invoice.count({
      where: { brandId: brand.id },
    });
    if (invoiceCount > 0) {
      return {
        success: false,
        message: `Has ${invoiceCount} invoice${invoiceCount !== 1 ? "s" : ""}`,
      };
    }
  }

  if (creator) {
    const creatorActiveCampaigns = await db.campaign.count({
      where: {
        lineItems: { some: { creatorId: creator.id } },
        status: { in: ["active", "completed"] },
      },
    });
    if (creatorActiveCampaigns > 0) {
      return {
        success: false,
        message: `Has ${creatorActiveCampaigns} active/completed campaign${creatorActiveCampaigns !== 1 ? "s" : ""} as creator`,
      };
    }

    const payoutCount = await db.payout.count({
      where: { lineItem: { creatorId: creator.id } },
    });
    if (payoutCount > 0) {
      return {
        success: false,
        message: `Has ${payoutCount} payout${payoutCount !== 1 ? "s" : ""}`,
      };
    }
  }

  return { success: true, message: "Safe to delete" };
};
