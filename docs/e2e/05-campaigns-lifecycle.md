# 05 — Campaigns: Status Lifecycle

## Goal

Verify the campaign status state machine: `draft → active → completed | cancelled`, and that invalid transitions are blocked in the UI.

## Status rules (reference)

From `src/features/campaigns/status.ts`:

| From        | Allowed next             | Disallowed                        |
| ----------- | ------------------------ | --------------------------------- |
| `draft`     | `active`, `cancelled`    | `completed` (must activate first) |
| `active`    | `completed`, `cancelled` | `draft` (no rewind)               |
| `completed` | —                        | terminal                          |
| `cancelled` | —                        | terminal                          |

The Overview tab on a campaign shows a workflow stepper with the next-step CTA (e.g. "Activate campaign", "Mark as completed"). A separate "Cancel campaign" button appears alongside while cancellation is still possible.

## Preconditions

- 04-campaigns-structure passed.
- A draft campaign `Spring Launch` exists with two line items and a platform fee.
- A second draft campaign exists with one line item (used for the cancel path).
- Stripe CLI forwarder running.
- Stripe test dashboard open at https://dashboard.stripe.com/test/invoices.

Throughout this doc, `<spring-launch-id>` and `<second-id>` refer to the URL ids of those two campaigns.

---

## A. draft → active (the happy path)

1. **Do:** Open `/admin/campaigns/<spring-launch-id>`. Overview tab.
   **Expect:** Status badge reads "Draft". The workflow stepper highlights "Draft" and surfaces a primary **"Activate campaign"** button on the right (with a "Cancel campaign" ghost button beside it).
2. **Do:** Click **Activate campaign**.
   **Expect:** A dedicated activation dialog opens (NOT the generic confirm dialog). It shows: brand, payment terms, line items table (with each creator + amount), platform fee row, and a Total row. A primary "Activate campaign" button in the dialog footer.
3. **Do:** Click **Activate campaign** in the dialog.
   **Expect:** Spinner, toast confirming. Dialog closes. Status badge flips to **Active**. The "Activate campaign" CTA disappears; "Mark as completed" appears as the next CTA, with "Cancel campaign" still available.
4. **Expect:** Line items tab — the line items table is now **read-only** (no edit/delete icons, no "Add line item" button). The Platform fee row is read-only.
5. **Expect (Window B — Stripe):** Within ~5 seconds, a new Invoice appears in https://dashboard.stripe.com/test/invoices. Status: **draft** (assuming the brand has `autoFinalizeInvoices = false`). Customer matches the campaign's brand. Amount = €2,645.00. Metadata includes `campaign_id` matching the URL.
6. **Expect:** Payouts tab on the campaign detail page — two payout rows now exist (one per line item), both with status **awaiting_payment** (invoice not paid yet).

---

## B. Editing rules after activation

1. **Do:** Overview tab. Try editing the **Reference ID** field.
   **Expect:** Field is disabled (greyed out). Hover tooltip says it's locked because the campaign is no longer in draft.
2. **Do:** Try editing **Name** and **Brief**.
   **Expect:** Both still editable — non-financial fields stay open in any status.
3. **Do:** Line items tab.
   **Expect:** No add/edit/delete controls. Just the read-only table.

---

## C. active → completed

1. **Do:** Overview tab → click **Mark as completed**.
   **Expect:** A confirm dialog opens with a description and a primary **"Mark as completed"** button.
2. **Do:** Confirm.
   **Expect:** Spinner, toast, status badge flips to **Completed**. The workflow stepper is now terminal — no further "next step" CTA appears. The "Cancel campaign" button is gone (you can't cancel a completed campaign).
3. **Expect:** Payouts tab — payouts remain in their current state (still `awaiting_payment` since we haven't paid the invoice yet). Completion of the campaign is a precondition for payout release; we'll exercise that in [07-payouts.md](./07-payouts.md).

---

## D. active → cancelled (via the second campaign)

1. **Do:** Open the second campaign (`<second-id>`). Activate it via the same flow as section A.
   **Expect:** Status flips to Active. A Stripe draft invoice is created.
2. **Do:** Overview tab → click **Cancel campaign** (ghost button).
   **Expect:** A confirm dialog titled "Cancel this campaign?" with body "The campaign will be marked as cancelled. This action cannot be undone." Primary button **"Cancel campaign"**.
3. **Do:** Confirm.
   **Expect:** Spinner, toast, status flips to **Cancelled**. Workflow stepper is terminal.
4. **Expect (Stripe):** The brand-side Stripe invoice for this campaign is **not** automatically voided in the current implementation — that's a known gap. The pending payouts remain in the DB but cannot be released (campaign is not `completed`). File a bug if the behaviour has since been changed to auto-void.

---

## E. draft → cancelled

1. **Do:** Create a third draft campaign (any brand, one line item of `100.00` for a verified creator). Save as draft.
2. **Do:** On its detail page → Overview → click **Cancel campaign**. Confirm.
   **Expect:** Status flips to **Cancelled**. No Stripe invoice was ever created (we never activated).

---

## Failure modes

### F1. Cannot un-cancel

1. **Do:** On the cancelled campaign from section E, inspect the Overview tab.
   **Expect:** No status-change CTAs. Workflow stepper terminal.

### F2. Cannot un-complete

1. **Do:** On `Spring Launch` (completed), inspect the Overview tab.
   **Expect:** No status-change CTAs. Workflow stepper terminal.

### F3. Cannot skip draft → completed

1. **Expect:** There is no "Mark as completed" button while in draft. Only "Activate campaign" and "Cancel campaign" appear. The state machine enforces it both client- and server-side.

### F4. Activation with no verified creators on line items

This is hard to reproduce after 03-creators. To exercise it: create a campaign whose line items reference an _unverified_ creator (you'd need to manually link one via Prisma Studio). On activation, the server action throws and the dialog shows an error toast.

---

## Cleanup / handoff to the next scenario

After this scenario:

- `Spring Launch` — **completed**, has a Stripe draft invoice waiting to be finalized.
- Second campaign — **cancelled** (after activation), Stripe invoice exists but campaign blocks payout.
- Third campaign — **cancelled** from draft, no Stripe artifacts.

[06-invoices.md](./06-invoices.md) picks up `Spring Launch`'s draft invoice and walks it through finalize → pay → webhook. [07-payouts.md](./07-payouts.md) then releases the payouts.

## Notes

- The activation dialog only appears on `draft → active`. Other transitions use the generic confirm dialog.
- Status is intentionally **not** part of the campaign edit form — the only way to change it is the dedicated transition buttons. If you find a "Status" dropdown in any form, that's a regression.
