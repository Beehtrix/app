"use client";

import { Check, ExternalLink, Loader2 } from "lucide-react";
import { useAction } from "next-safe-action/hooks";
import { toast } from "sonner";
import { SectionShell } from "@/components/shared/admin/shared/section-shell";
import { Button } from "@/components/ui/button";
import { stripeDashboardUrl } from "@/config/stripe";
import { adminCreateOnboardingLinkAction } from "@/features/creators/actions";
import type { CreatorStripeAccount } from "@/features/creators/stripe-account";
import { cn } from "@/lib/utils";

export function StripeConnectSection({
  creatorId,
  stripeAccountId,
  stripeStatus,
}: {
  creatorId: string;
  stripeAccountId: string | null;
  stripeStatus: CreatorStripeAccount | null;
}) {
  const { execute: generateOnboardingLink, status: onboardingLinkStatus } =
    useAction(adminCreateOnboardingLinkAction, {
      onSuccess: async ({ data }) => {
        if (!data?.url) {
          toast.error("Failed to create onboarding link");
          return;
        }
        try {
          await navigator.clipboard.writeText(data.url);
          toast.success("Onboarding link copied to clipboard");
        } catch {
          toast.error("Failed to copy link to clipboard");
        }
      },
      onError: ({ error }) => {
        toast.error(error.serverError ?? "Failed to create onboarding link");
      },
    });
  const isGeneratingOnboardingLink = onboardingLinkStatus === "executing";

  const isConnected = !!stripeAccountId;
  const isOnboarded = !!stripeStatus?.isDetailsSubmitted;
  const isRecipientActive = !!stripeStatus?.isRecipientActive;
  const isMerchantActive = !!stripeStatus?.isMerchantActive;
  const isVerified = stripeStatus?.isVerified ?? false;

  const overall = !isConnected
    ? { label: "Not connected", tone: "muted" as const }
    : isVerified
      ? { label: "Active", tone: "success" as const }
      : { label: "Onboarding incomplete", tone: "warning" as const };

  const showOnboardingButton = isConnected && !isVerified;

  return (
    <SectionShell
      title="Stripe Connect"
      description="Account used to send payouts to this creator."
      action={
        showOnboardingButton ? (
          <Button
            type="button"
            variant="outline"
            disabled={isGeneratingOnboardingLink}
            onClick={() => generateOnboardingLink({ creatorId })}
          >
            {isGeneratingOnboardingLink && (
              <Loader2 className="size-4 animate-spin" />
            )}
            Generate onboarding link
          </Button>
        ) : null
      }
    >
      <div className="rounded-lg border bg-card/50">
        <div className="flex items-center justify-between gap-4 border-b border-border/60 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <StatusDot tone={overall.tone} />
            <span className="text-sm font-medium">{overall.label}</span>
          </div>
          {stripeAccountId ? (
            <a
              href={stripeDashboardUrl(`/connect/accounts/${stripeAccountId}`)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              {stripeAccountId}
              <ExternalLink className="size-3" />
            </a>
          ) : null}
        </div>
        <ul className="divide-y divide-border/60">
          <Stage label="Account created" complete={isConnected} />
          <Stage
            label="Onboarding details submitted"
            complete={isOnboarded}
            disabled={!isConnected}
          />
          <Stage
            label="Payouts enabled"
            complete={isRecipientActive}
            disabled={!isConnected}
          />
          <Stage
            label="Invoicing enabled"
            complete={isMerchantActive}
            disabled={!isConnected}
          />
        </ul>
      </div>
    </SectionShell>
  );
}

function Stage({
  label,
  complete,
  disabled,
}: {
  label: string;
  complete: boolean;
  disabled?: boolean;
}) {
  return (
    <li
      className={cn(
        "flex items-center gap-2.5 px-4 py-2.5 text-sm",
        disabled && "text-muted-foreground/60",
      )}
    >
      <span
        className={cn(
          "flex size-4 shrink-0 items-center justify-center rounded-full border",
          complete
            ? "border-success bg-success/10 text-success"
            : "border-border bg-transparent",
        )}
      >
        {complete && <Check className="size-2.5" strokeWidth={3} />}
      </span>
      <span className={cn(complete ? "text-foreground" : "")}>{label}</span>
    </li>
  );
}

function StatusDot({ tone }: { tone: "success" | "warning" | "muted" }) {
  return (
    <span
      className={cn(
        "size-2 rounded-full",
        tone === "success" && "bg-success",
        tone === "warning" && "bg-warning",
        tone === "muted" && "bg-muted-foreground/40",
      )}
    />
  );
}
