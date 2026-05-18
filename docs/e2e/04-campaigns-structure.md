# 04 — Campaigns: Structure & Line Items

## Goal

Verify campaign CRUD without status transitions: create as draft, add/edit/delete line items, set platform fee, edit campaign metadata. Status transitions (draft → active → completed → cancelled) are covered in [05-campaigns-lifecycle.md](./05-campaigns-lifecycle.md).

## Preconditions

- 02-brands and 03-creators passed.
- At least one **verified** creator exists (shows "Verified" in `/admin/creators`).
- At least one brand exists.
- Logged in as admin.

## Test data

Use these values or adjust to avoid collisions.

| Field | Value |
|---|---|
| Campaign name | `Spring Launch` |
| Brand | the brand you created in 02-brands |
| Brief | `Spring product launch with two creator videos` |
| Reference ID | `PO-001` |
| Line item 1 | a verified creator, amount `1500.00`, description `Main launch video` |
| Line item 2 | same creator, amount `800.00`, description `Teaser short` |
| Platform fee | `345.00` (15% of 2300) |

---

## A. Create as draft — happy path

1. **Do:** Navigate to `/admin/campaigns`. Click **Add Campaign**.
   **Expect:** Lands on `/admin/campaigns/new`. Full-page form with inline title, brand selector, line items table, platform fee row, and a sticky footer with an **"Activate on save"** switch (off by default), "Discard", and **"Save draft"** button.
2. **Do:** Type the campaign name.
3. **Do:** Select the brand.
   **Expect:** The line-items section becomes interactive (it was disabled with "Pick a brand first"). The campaign's currency is now locked to the brand's (EUR by default).
4. **Do:** Fill **Brief** and **Reference ID** per the table.
5. **Do:** Add line item 1 — pick a verified creator, type description, amount.
   **Expect:** The dropdown shows only **verified** creators. Unverified creators do not appear.
6. **Do:** Click **+ Add line item** and add line item 2 with the same creator, different description, amount `800.00`.
7. **Do:** Set the **Platform fee** row to `345.00`.
   **Expect:** Total row updates: `2,645.00 EUR — billed to <brand>`.
8. **Do:** Keep "Activate on save" OFF. Click **Save draft**.
   **Expect:** Spinner, toast confirming, redirect to `/admin/campaigns/<id>`.

---

## B. Detail page — structure

1. **Do:** On `/admin/campaigns/<id>`, inspect the header.
   **Expect:** A monogram avatar (first two letters of the name), the campaign name, a **draft** status badge, and "<brand> · Created \<date\>" below.
2. **Do:** Inspect the tab strip.
   **Expect:** Three tabs: **Overview**, **Line items** (count badge: 2), **Payouts** (count badge: 0 — no payouts exist until activation).
3. **Do:** Click **Overview**.
   **Expect:** An edit-campaign form showing the campaign fields (name, brief, reference id) — all editable since the campaign is in draft. A workflow stepper at the bottom shows the current status and the next-step CTA "Activate campaign".
4. **Do:** Click **Line items**.
   **Expect:** A table with rows for line item 1 and line item 2 (each showing creator name + EUR amount), an editable Platform fee row, and a totals row. The currency shows EUR throughout. An "Add line item" button at the bottom.
5. **Do:** Click **Payouts**.
   **Expect:** Empty state — payouts are created on campaign activation.

---

## C. Edit line items — draft only

### C.1 Add a line item
1. **Do:** Line items tab → click **Add line item**.
   **Expect:** A Dialog (NOT a sheet) opens titled "Add line item" with Creator/Description/Amount fields.
2. **Do:** Fill creator, amount `100.00`, description `Bonus`. Click **Add line item**.
   **Expect:** Dialog closes, toast confirms, table now shows 3 rows. Totals update.

### C.2 Edit a line item
1. **Do:** Click the edit (pencil) icon on the bonus row.
   **Expect:** Dialog opens titled "Edit line item" with prefilled values. Submit button reads "Save changes".
2. **Do:** Change amount to `150.00`. Click **Save changes**.
   **Expect:** Toast, table updates, totals recompute.

### C.3 Delete the bonus line item
1. **Do:** Click the delete (trash) icon on the bonus row. Confirm in the dialog.
   **Expect:** Row disappears, totals recompute back to `2,645.00 EUR`.

### C.4 Edit the platform fee inline
1. **Do:** Click the platform fee value, change to `400.00`, blur or save.
   **Expect:** Total updates to `2,700.00 EUR`.
2. **Do:** Change back to `345.00`.

---

## D. Estimated payout display (FX)

This only renders if a creator's currency differs from the campaign's currency.

1. **Do:** If your line-item creator's currency is non-EUR (check their Payouts tab), inspect a line-item row.
   **Expect:** Below the EUR amount, a smaller "≈ \$X.XX USD" (or equivalent) estimate. If frankfurter.app is unreachable, the estimate is **hidden** (it must NOT show "≈ €1500 USD" or any misleading equal value).
2. **Do:** If both currencies are EUR, no estimate is shown — that's correct.

---

## E. Edit campaign metadata (name / brief / referenceId)

1. **Do:** Overview tab → change name (append " v2"). Save.
   **Expect:** Toast, page title and breadcrumb update.
2. **Do:** Change brief. Save.
3. **Do:** Change reference ID to `PO-002`. Save. (Note: reference ID is **draft-only** editable — verify the field becomes disabled after activation in [05-campaigns-lifecycle.md](./05-campaigns-lifecycle.md).)
4. **Do:** Restore everything to the section A test data so [05-campaigns-lifecycle.md](./05-campaigns-lifecycle.md) starts from a known state.

---

## Failure modes

### F1. Amount < €0.01
1. **Do:** Try to add a line item with amount `0` or `0.00`.
   **Expect:** Inline validation error "Amount must be at least €0.01". Dialog does not submit.

### F2. Line item requires a creator
1. **Do:** Try to submit the line item dialog without selecting a creator.
   **Expect:** Validation error "Creator is required".

### F3. Unverified creator not selectable
1. **Do:** If you have an unverified creator, open the creator dropdown.
   **Expect:** They do not appear in the list. Only verified creators are selectable.

### F4. Negative platform fee
1. **Do:** Try to set platform fee to `-1`.
   **Expect:** Validation error "Fee must be non-negative". Save is blocked.

### F5. Save draft without a brand
1. **Do:** On `/admin/campaigns/new`, fill name only.
   **Expect:** "Save draft" button stays disabled.

### F6. Auto-activate with no line items
1. **Do:** Flip "Activate on save" ON before adding any line items.
   **Expect:** The submit button is disabled or shows a hint requiring at least one line item.

---

## Cleanup

- Leave `Spring Launch` as a draft for [05-campaigns-lifecycle.md](./05-campaigns-lifecycle.md).
- Create a second draft (same brand, one line item of `500.00`) — [05-campaigns-lifecycle.md](./05-campaigns-lifecycle.md) will use it for the cancel path.

## Notes

- Editing line items, platform fee, and reference ID is **only allowed while the campaign is in draft**. Name and brief remain editable in any status.
- The campaign's currency is **snapshotted from the brand** at creation and never mutated. If you ever need a different currency, the brand's currency must change first (which is locked once any invoice is finalized — see 02-brands section E).
