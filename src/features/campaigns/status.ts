export const CampaignStatus = {
  draft: "draft",
  active: "active",
  completed: "completed",
  cancelled: "cancelled",
} as const;

export type CampaignStatus =
  (typeof CampaignStatus)[keyof typeof CampaignStatus];

export const VALID_TRANSITIONS: Record<CampaignStatus, CampaignStatus[]> = {
  // Draft campaigns are deleted (adminDeleteCampaignAction), not cancelled —
  // there is no invoice or payout to unwind and no audit trail worth keeping.
  [CampaignStatus.draft]: [CampaignStatus.active],
  [CampaignStatus.active]: [CampaignStatus.completed, CampaignStatus.cancelled],
  [CampaignStatus.completed]: [],
  [CampaignStatus.cancelled]: [],
};

export function canTransition(
  from: CampaignStatus,
  to: CampaignStatus,
): boolean {
  return VALID_TRANSITIONS[from].includes(to);
}

export function getNextStatuses(current: CampaignStatus): CampaignStatus[] {
  return VALID_TRANSITIONS[current];
}

const INVOICEABLE_STATUSES = new Set<string>([
  CampaignStatus.active,
  CampaignStatus.completed,
]);

/** Campaigns whose status allows an invoice to exist (active or completed). */
export function invoiceableCampaigns<T extends { status: string }>(
  campaigns: T[],
): T[] {
  return campaigns.filter((c) => INVOICEABLE_STATUSES.has(c.status));
}
