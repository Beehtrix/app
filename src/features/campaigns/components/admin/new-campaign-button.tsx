import { Plus } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export function NewCampaignButton({ brandId }: { brandId?: string }) {
  return (
    <Button size="sm" asChild>
      <Link
        href={
          brandId
            ? `/admin/campaigns/new?brandId=${brandId}`
            : "/admin/campaigns/new"
        }
      >
        <Plus data-icon="inline-start" />
        <span className="hidden sm:inline">New Campaign</span>
      </Link>
    </Button>
  );
}
