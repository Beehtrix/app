# 03 — Creators

## Goal

Verify creator CRUD, channels CRUD on the Settings section, Stripe Connect onboarding link generation, and the verification-status column behaviour.

## Preconditions

- 01-auth and 02-brands passed.
- Logged in as admin.
- Stripe CLI forwarder running.
- Stripe test dashboard open at https://dashboard.stripe.com/test/connect/accounts/overview.

## Test data

Use these values or adjust to avoid collisions in your DB.

| Field | Value |
|---|---|
| Creator name | `Alice Creator` |
| Owner name | `Alice Creator` |
| Owner email | a fresh address, e.g. `alice@example.com` |
| Initial channel | YouTube, handle `@alice`, url `youtube.com/@alice`, followers `12000` |
| Second channel (added later) | TikTok, handle `@alice-tt`, followers `45000` |

---

## A. Create — happy path

1. **Do:** From `/admin`, click **Creators**.
   **Expect:** `/admin/creators` page. "Add creator" button at top right.
2. **Do:** Click **Add creator**.
   **Expect:** Lands on `/admin/creators/new`. Full-page form with back link "← Creators", inline title placeholder "Untitled creator", OWNER section, and a **CHANNELS & REACH** section showing a table pre-populated with **one empty YouTube row** ("At least one channel is required"). Sticky footer with disabled "Create creator".
3. **Do:** Type the creator name.
4. **Do:** Fill OWNER — Owner name + Owner email.
5. **Do:** In the channels table, the first row's platform is already "youtube". Fill handle, url, followers.
   **Expect:** Above the table, the reach summary updates: "1 channel · 12K total reach".
6. **Do:** Click **Create creator** (now enabled).
   **Expect:** Spinner, toast "Creator created", redirect to `/admin/creators/<id>`.
7. **Expect (Window B — Stripe Connect):** A new Connect account (`acct_…`) appears under Connect → Accounts. Its email matches the owner email, type is **Express**.

---

## B. Detail page — tab structure

1. **Do:** Inspect tabs on `/admin/creators/<id>`.
   **Expect:** Four tabs: **Overview**, **People** (badge: 1), **Campaigns** (badge: 0), **Payouts**. Default is Overview.
2. **Do:** Click **Overview**.
   **Expect:** Three vertically stacked sections separated by horizontal rules:
     - Edit-organization form (name + slug)
     - **Channels section** showing the one YouTube row from the create form
     - Danger Zone (delete card)
3. **Do:** Click **Payouts**.
   **Expect:** A panel showing the Stripe Connect status — should read **Pending** / **Onboarding incomplete** since this account hasn't been onboarded. A **"Generate onboarding link"** button is visible.

---

## C. Channels CRUD (on detail page)

### C.1 Add a second channel
1. **Do:** Overview tab → scroll to the Channels card → click **Add channel**.
   **Expect:** A new empty row appears at the bottom of the table.
2. **Do:** Set platform = **TikTok**, handle, followers. Save (observe Loader2 spinner).
   **Expect:** Toast confirming save. Reload — both rows persist. Reach summary updates.

### C.2 Edit an existing channel
1. **Do:** Change the YouTube follower count. Save.
   **Expect:** Toast, persists on reload.

### C.3 Delete a channel
1. **Do:** Click the trash icon on the TikTok row. Save.
   **Expect:** Row disappears. The trash icon on the **last remaining** row is disabled (creators must have at least one channel).

### C.4 Re-add the TikTok channel
Restore it for downstream scenarios. Save.

---

## D. Generate Stripe Connect onboarding link

1. **Do:** Payouts tab → click **Generate onboarding link**.
   **Expect:** Spinner briefly. Toast "Onboarding link copied to clipboard".
2. **Do:** Paste the clipboard contents into a new browser tab.
   **Expect:** A `https://connect.stripe.com/setup/...` URL that loads Stripe's Express onboarding flow.
3. **Do (optional but recommended):** Complete onboarding with Stripe test data (business type: individual, test SSN `000-00-0000`, test bank `000123456789` / routing `110000000`). Stripe will redirect back to a return URL.
4. **Expect (after webhook lands):** Within ~10 seconds, the Payouts tab status flips to **Verified** (details submitted + payouts enabled). Stripe Connect dashboard shows the account as enabled.

If you don't complete onboarding, downstream scenarios will need a separately-onboarded "verified" creator. Check your creators list — you may already have one from earlier work.

---

## E. Creator list — verification status column

1. **Do:** Navigate to `/admin/creators`.
   **Expect:** The data table includes a Stripe verification column with one of:
     - **Verified** — green (details submitted, payouts enabled)
     - **Incomplete** — yellow (details submitted but can't receive)
     - **Pending** — gray (no details submitted)
   Statuses are fetched in parallel from the Stripe API at page render, so the column may briefly render skeletons.
2. **Expect:** Your new creator shows **Pending** until you complete section D, then **Verified**.

---

## F. Edit profile

1. **Do:** Overview tab → change name (append a suffix). Save.
   **Expect:** Toast, breadcrumb updates, persists on reload.
2. **Do:** Change back.

---

## G. Add a second creator (verified) for downstream scenarios

Repeat the full path with a different name (e.g. `Bob Creator`). **Complete onboarding** for at least one creator — campaign line items require verified creators in [04-campaigns-structure.md](./04-campaigns-structure.md).

---

## Failure modes

### F1. Required-field validation
1. **Do:** On `/admin/creators/new`, fill only the name.
   **Expect:** "Create creator" stays disabled with "Fill in N required fields to create".

### F2. Channel handle required
1. **Do:** Fill name + owner. Leave the first channel's handle blank.
   **Expect:** Button stays disabled — handle is required.

### F3. Cannot delete the last channel
1. **Do:** On a creator's Settings → Channels, try to delete every channel.
   **Expect:** The trash icon on the last row is disabled. Form blocks saving zero channels.

### F4. Discard / draft restore
Same as 02-brands sections F3 / F4 — the form auto-saves to localStorage and restores on refresh.

### F5. Onboarding link with no Stripe account
This should not be reachable in normal flow (the Stripe account is auto-created at creator creation). If you find a creator without `stripeAccountId`, the **Generate onboarding link** button should be hidden or disabled.

---

## Cleanup

- Keep both creators for downstream scenarios.
- Stripe Connect test accounts can stay; they're free in test mode.

## Notes

- The **Channels** model replaced the older `platformMetadata` JSON column. If you see any "platform metadata" terminology in the UI, that's a bug to file.
- Creator currency comes from `account.defaults.currency` on Stripe Connect verification — until onboarding completes, it defaults to EUR. After verification it may switch to USD/GBP/etc., which affects the estimated-payout display in campaigns.
