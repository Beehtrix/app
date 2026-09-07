"use client";

import { Check } from "lucide-react";
import { StatusFlip } from "@/components/shared/motion";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { OnboardingState } from "./use-onboarding-state";

interface BannerProps {
  state: OnboardingState;
}

function SimulateLink({ state }: BannerProps) {
  return (
    <button
      type="button"
      onClick={state.verify}
      className="text-xs text-primary underline underline-offset-4"
    >
      Simulate verification
    </button>
  );
}

export function StripeSetupCard({ state }: BannerProps) {
  const pending = state.stripe === "pending";
  return (
    <div className="rounded-xl border bg-card shadow-sm">
      <div className="flex items-center justify-between border-b px-5 py-4">
        <div>
          <h2 className="text-base font-semibold">Set up payouts</h2>
          <p className="text-sm text-muted-foreground">
            Two steps before you can be booked on campaigns.
          </p>
        </div>
        <span className="text-xs tabular-nums text-muted-foreground">
          <StatusFlip flipKey={state.stripe}>{pending ? 1 : 0} of 2</StatusFlip>
        </span>
      </div>
      <ol>
        <TaskRow
          index={1}
          done={pending}
          active={!pending}
          title="Connect with Stripe"
          description="Have your ID and bank details ready. About five minutes."
          action={
            pending ? null : (
              <Button type="button" onClick={state.connectStripe}>
                Connect with Stripe
              </Button>
            )
          }
          flipKey={state.stripe}
        />
        <TaskRow
          index={2}
          done={false}
          active={pending}
          title="Stripe verifies your details"
          description={
            pending
              ? "In review. Usually clears within a day."
              : "Usually within a day. Nothing to do on your side."
          }
          action={pending ? <SimulateLink state={state} /> : null}
          flipKey={state.stripe}
        />
      </ol>
    </div>
  );
}

function TaskRow({
  index,
  done,
  active,
  title,
  description,
  action,
  flipKey,
}: {
  index: number;
  done: boolean;
  active: boolean;
  title: string;
  description: string;
  action: React.ReactNode;
  flipKey: string;
}) {
  return (
    <li
      className={cn(
        "flex items-center gap-4 border-b px-5 py-4 last:border-b-0",
        !done && !active && "text-muted-foreground/70",
      )}
    >
      <StatusFlip
        flipKey={flipKey}
        className={cn(
          "flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-medium tabular-nums",
          done && "border-success bg-success text-success-foreground",
          active && !done && "border-primary text-primary",
        )}
      >
        {done ? <Check className="size-3.5" strokeWidth={3} /> : index}
      </StatusFlip>
      <div className="min-w-0 flex-1">
        <p className={cn("text-sm font-medium", done && "line-through")}>
          {title}
        </p>
        <StatusFlip flipKey={flipKey}>
          <p className="text-sm text-muted-foreground">{description}</p>
        </StatusFlip>
      </div>
      <StatusFlip flipKey={flipKey}>{action}</StatusFlip>
    </li>
  );
}
