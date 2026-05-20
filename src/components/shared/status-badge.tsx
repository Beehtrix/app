import type { ComponentProps } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type BadgeVariant = ComponentProps<typeof Badge>["variant"];

// Status palette is grouped by *meaning*, not by feature module, so the
// same color carries the same signal everywhere:
//   secondary  . Pre-state, nothing to do yet
//   info       . In flight on the normal happy path
//   success    . Terminal positive
//   warning    . Needs admin attention
//   destructive. Terminal negative
const SECONDARY = { variant: "secondary", dot: "bg-muted-foreground" } as const;
const INFO = { variant: "info", dot: "bg-info" } as const;
const SUCCESS = { variant: "success", dot: "bg-success" } as const;
const WARNING = { variant: "warning", dot: "bg-warning" } as const;
const DESTRUCTIVE = {
  variant: "destructive",
  dot: "bg-destructive",
} as const;

const STATUS_CONFIG: Record<string, { variant: BadgeVariant; dot: string }> = {
  draft: SECONDARY,
  awaiting_payment: SECONDARY,
  unverified: SECONDARY,
  void: SECONDARY,
  canceled: SECONDARY,

  active: INFO,
  open: INFO,
  pending: INFO,
  submitted: INFO,
  invited: INFO,
  incomplete: INFO,

  completed: SUCCESS,
  paid: SUCCESS,
  released: SUCCESS,
  approved: SUCCESS,
  published: SUCCESS,
  accepted: SUCCESS,
  verified: SUCCESS,

  paused: WARNING,
  revision: WARNING,
  overdue: WARNING,

  cancelled: DESTRUCTIVE,
  rejected: DESTRUCTIVE,
  expired: DESTRUCTIVE,
  uncollectible: DESTRUCTIVE,
};

const DEFAULT_CONFIG: { variant: BadgeVariant; dot: string } = {
  variant: "outline",
  dot: "bg-muted-foreground",
};

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status.toLowerCase()] ?? DEFAULT_CONFIG;

  return (
    <Badge
      variant={config.variant}
      className={cn("capitalize gap-1.5", className)}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", config.dot)} />
      {status.replace(/_/g, " ")}
    </Badge>
  );
}

export function getStatusVariant(status: string): BadgeVariant {
  return STATUS_CONFIG[status.toLowerCase()]?.variant ?? "outline";
}
