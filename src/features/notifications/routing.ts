import type { AdminNotificationItem } from "@/features/notifications/db";

/**
 * Resolve an admin notification to a deep link. Returns null when we
 * lack context to navigate; the row is then markable-as-read only.
 */
export function notificationHref(n: AdminNotificationItem): string | null {
  if (n.type === "self_billing_failed" && n.campaignId && n.entityId) {
    return `/admin/campaigns/${n.campaignId}?tab=payouts#payout-${n.entityId}`;
  }
  if (n.entity === "campaign" && n.entityId) {
    return `/admin/campaigns/${n.entityId}`;
  }
  if (n.entity === "invoice" && n.entityId) {
    return `/admin/invoices/${n.entityId}`;
  }
  if (n.entity === "payout" && n.campaignId) {
    return `/admin/campaigns/${n.campaignId}?tab=payouts#payout-${n.entityId}`;
  }
  if (n.entity === "creator" && n.entityId) {
    return `/admin/creators/${n.entityId}`;
  }
  return null;
}
