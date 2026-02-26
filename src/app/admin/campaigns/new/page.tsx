import { CreateCampaignForm } from "@/components/admin/campaigns/create-campaign-form";
import { Heading } from "@/components/admin/navigation/heading";
import { requireAdmin } from "@/lib/auth/helpers";
import { db } from "@/lib/prisma";

export default async function CreateCampaignPage() {
  await requireAdmin();

  // Fetch Brands
  const brands = await db.organization.findMany({
    where: { type: "brand" },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  // Fetch Creators
  const creators = await db.organization.findMany({
    where: { type: "creator" },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  return (
    <div className="container mx-auto space-y-4">
      <Heading
        title="Create Campaign"
        description="Launch a new campaign for a brand."
      />
      <CreateCampaignForm brands={brands} creators={creators} />
    </div>
  );
}
