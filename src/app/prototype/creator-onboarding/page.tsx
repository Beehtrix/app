// Prototype: creator self-onboarding as a short wizard (profile, channels) followed by the dashboard with a sidebar progress card for Stripe.
"use client";

import { PrototypeStages } from "@/components/shared/prototype-stages";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { Stage } from "./fake-data";
import { CreatorOnboarding } from "./onboarding";
import { useOnboardingState } from "./use-onboarding-state";

const STAGES: { id: Stage; label: string }[] = [
  { id: "invited", label: "Invited" },
  { id: "fresh", label: "Fresh" },
  { id: "pending", label: "Stripe pending" },
  { id: "verified", label: "Verified with work" },
];

export default function CreatorOnboardingPrototypePage() {
  const state = useOnboardingState();

  return (
    <TooltipProvider>
      <CreatorOnboarding state={state} />
      <PrototypeStages
        stages={STAGES}
        active={state.stage}
        onSelect={state.jumpTo}
      />
    </TooltipProvider>
  );
}
