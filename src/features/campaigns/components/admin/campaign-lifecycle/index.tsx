"use client";

import { X } from "lucide-react";
import {
  type CampaignStatus,
  getNextStatuses,
} from "@/features/campaigns/status";
import type { Campaign } from "@/generated/prisma/client";
import { buildSteps } from "./build-steps";
import { CancelCampaignButton } from "./lifecycle-actions";
import { Timeline } from "./timeline";
import type { CampaignLifecycleProps } from "./types";

export { ActivateDialog, CancelCampaignButton } from "./lifecycle-actions";

export function CampaignLifecycle({
  campaign,
  invoice,
  payouts,
  invoicePaid,
  platformFeeAmount,
}: CampaignLifecycleProps) {
  const status = campaign.status as CampaignStatus;

  if (status === "cancelled") {
    return <CancelledPanel campaign={campaign} />;
  }

  const steps = buildSteps({
    campaign,
    invoice,
    payouts,
    invoicePaid,
    platformFeeAmount,
  });

  const canCancel = getNextStatuses(status).includes("cancelled");

  return (
    <div className="space-y-5">
      <Timeline steps={steps} />
      {canCancel && (
        <div className="border-t pt-4">
          <CancelCampaignButton campaign={campaign} />
        </div>
      )}
    </div>
  );
}

function CancelledPanel({ campaign }: { campaign: Campaign }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-5 py-4">
      <span className="mt-0.5 flex size-6 items-center justify-center rounded-full bg-destructive/15 text-destructive ring-1 ring-destructive/30">
        <X className="size-3.5" />
      </span>
      <div>
        <p className="text-sm font-medium">Campaign cancelled</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {campaign.name} was cancelled. No further lifecycle actions are
          available.
        </p>
      </div>
    </div>
  );
}
