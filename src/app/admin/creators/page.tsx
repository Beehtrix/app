import { Heading } from "@/components/shared/navigation/heading";
import { OrganizationsDataTable as DataTable } from "@/features/admins/components/data-table";
import { requireAdmin } from "@/lib/auth-helpers";
import { db } from "@/lib/prisma";

const PLATFORM_ORDER: Record<string, number> = {
  youtube: 0,
  instagram: 1,
  tiktok: 2,
  twitter: 3,
  linkedin: 4,
  substack: 5,
  other: 6,
};

export default async function OrganizationsPage() {
  await requireAdmin();

  const creators = await db.creator.findMany({
    select: {
      stripeVerified: true,
      currency: true,
      taxCountry: true,
      organization: {
        select: { id: true, name: true, createdAt: true },
      },
      channels: { select: { platform: true } },
      campaignLineItems: { select: { campaignId: true } },
    },
  });

  const rows = creators.map((creator) => {
    const platforms = [
      ...new Set(creator.channels.map((c) => c.platform)),
    ].sort((a, b) => (PLATFORM_ORDER[a] ?? 99) - (PLATFORM_ORDER[b] ?? 99));
    const campaigns = new Set(
      creator.campaignLineItems.map((li) => li.campaignId),
    );
    return {
      id: creator.organization.id,
      name: creator.organization.name,
      type: "creator" as const,
      createdAt: creator.organization.createdAt,
      currency: creator.currency,
      taxCountry: creator.taxCountry,
      totalCampaigns: campaigns.size,
      channels: platforms,
      stripeVerified: creator.stripeVerified,
    };
  });

  return (
    <div className="container mx-auto space-y-6">
      <Heading title="Creators" description="Manage your creators and users." />
      <DataTable
        data={rows}
        basePath="/admin/creators"
        organizationType="creator"
      />
    </div>
  );
}
