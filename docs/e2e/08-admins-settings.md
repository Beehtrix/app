# 08 — Admins, Users & Platform Settings

## Goal

Verify the admin-only screens that don't fit into a brand/creator/billing flow: the global Users page (Better Auth–backed), the per-user detail page, the Platform settings page (legal/tax identity), and the admin notification bell.

## Preconditions

- 01-auth passed.
- Logged in as admin.
- (Optional) 07-payouts section F was run to generate a self-billing failure notification — useful for testing the notification bell. If not, skip section E.

## Test data

| Field | Value |
|---|---|
| Invited user email | a fresh address, e.g. `invitee@example.com` |
| Invited user role | `admin` |

---

## A. Users list page

1. **Do:** Navigate to `/admin/users`.
   **Expect:** Heading "Users" with description "Manage all platform users." A data table with all users in the system: admins, brand owners, creator owners. Each row shows name, email, role, banned status, email-verified status, organization (brand/creator name), created date.
2. **Do:** Sort by Created date descending.
   **Expect:** Most recently created users at the top — should include the brand and creator owners you made in 02 and 03.
3. **Do:** Search/filter by part of an email.
   **Expect:** Table filters appropriately.

---

## B. User detail page

1. **Do:** Click a row (e.g. one of the creator owners).
   **Expect:** Lands on `/admin/users/<id>`. Page shows the user's basic info, role, ban controls, session list, and organization membership.
2. **Do:** Inspect the **Sessions** section.
   **Expect:** A table of active sessions (likely empty for an invited-but-never-logged-in user, or one row for an active session). A "Revoke" action per row.
3. **Do (be careful):** Do NOT revoke your own admin session. Do NOT ban the admin user.

---

## C. Invite a new admin user (covers the `set-password` flow end-to-end)

This exercises the magic-link → set-password flow that section G of 01-auth only smoke-tested.

1. **Do:** From `/admin/users`, find the **"Invite member"** button (it may live on a relevant detail page or in the admin's own organization people view). Click it.
   **Expect:** A Dialog opens with Email + Role fields and a "Send invite" checkbox (default checked).
2. **Do:** Enter the invited email, role `admin`, send invite checked. Submit.
   **Expect:** Toast "Member invited — sign-in email sent". The new user appears in `/admin/users` (role admin, email-verified false).
3. **Do:** Open the `pnpm dev` terminal and find the magic-link sign-in URL for the invited email (looks like `http://localhost:3000/api/auth/magic-link/verify?token=…`). Copy it.
4. **Do:** Open the URL in an incognito window.
   **Expect:** The user is auto-authenticated. Because they have no password, they are redirected to `/set-password`.
5. **Do:** On `/set-password`, set a password. Submit.
   **Expect:** Toast, then redirect. Since they are now an admin, they land on `/admin`.
6. **Do (cleanup):** Sign out of the incognito session. If you don't want the extra admin user hanging around, delete them from `/admin/users`.

---

## D. Platform settings (`/admin/settings`)

1. **Do:** Navigate to `/admin/settings`.
   **Expect:** A form bound to the single `Platform` row with fields for legal name, registered address, tax ID, and tax ID type. The fields are pre-filled with your existing platform identity.
2. **Do:** Change the tax country (e.g. swap to another country). Save.
   **Expect:** Toast confirming save. Reload — change persists.
3. **Do:** Revert back to the original value.

> ⚠️ The Platform row's `legalName` and address are **consumed by every self-billed creator invoice** (see [07-payouts.md](./07-payouts.md) section F). Don't blank them out unless you specifically want to test that failure path — and restore them right after.

---

## E. Admin notifications

1. **Precondition:** A `self_billing_failed` notification was generated in 07-payouts section F (or any other admin event).
2. **Do:** From any `/admin/*` page, locate the notification bell (top-right of the admin shell).
   **Expect:** A red dot or count badge indicating unread notifications.
3. **Do:** Click the bell.
   **Expect:** A dropdown or sheet listing notifications. Each row shows title (e.g. "Self-billed invoice failed"), body, and entity reference (e.g. payout id). Unread items are visually distinct.
4. **Do:** Click a `self_billing_failed` notification.
   **Expect:** Navigation to the relevant campaign's Payouts tab with the failed payout highlighted, or to the payout itself. A "Retry self-billed invoice" button is visible.
5. **Do:** Mark all as read (if such a control exists).
   **Expect:** Badge clears.

---

## F. Sidebar / navigation sanity

1. **Do:** Click each top-level sidebar item: Brands, Creators, Campaigns, Invoices, Payouts, Users, Settings.
   **Expect:** Each lands on its respective `/admin/...` page. No console errors.
2. **Do:** Use the browser back/forward buttons through the navigation history.
   **Expect:** Navigation behaves correctly; no broken pages.

---

## G. Command palette (Cmd+K)

1. **Do:** From any `/admin/*` page, press Cmd+K (Mac) or Ctrl+K.
   **Expect:** A command search dialog opens. Typing "brand" shows quick-create / quick-navigate entries (e.g. "Create new brand" → `/admin/brands/new`; "Create new creator" → `/admin/creators/new`).
2. **Do:** Pick "Create new creator" from the list.
   **Expect:** Navigates to `/admin/creators/new`.
3. **Do (cleanup):** Click **Discard** in the sticky footer (no draft to keep).

---

## Failure modes

### F1. Banning the admin user
1. **Do:** On the admin user's detail page, try the Ban control.
   **Expect:** The action is either blocked or, if it succeeds, recovery requires database surgery. **Do not do this** unless you have a recovery plan.

### F2. Deleting the Platform row
1. There is no UI to delete the Platform row. If you do it via Prisma Studio, the next `emitAdminEvent` call will warn-log "no Platform row" and silently no-op (notifications will be skipped).

### F3. Invite with already-used email
1. **Do:** Invite the same email twice.
   **Expect:** Either the second invite is a no-op (existing user gets re-magic-linked) or fails with a clear error toast — record current behaviour.

### F4. Invite a non-admin role
1. **Do:** Open the invite dialog. The current build only invites into the admin organization with admin role. Brand/creator invitations happen via the `/admin/brands/<id>/People` and `/admin/creators/<id>/People` tabs.

---

## Cleanup

- The invited admin user can stay or be deleted, your choice.
- Restore any Platform fields you changed in section D.

## Notes

- The Users page is backed by **Better Auth's** `listUsers` API, not a custom DB query. If results look stale, it's likely a session/cache issue rather than a Prisma mismatch.
- The Platform row is **a sibling to Brand/Creator** (see `docs/features/admin-management.md`). It is not a Better Auth concept; it just holds Eggflame's own legal/tax identity for use by self-billed invoices.
- Admin notifications fan out to all owners of the Platform organization. If you have multiple platform-org owners (e.g. you completed section C), they each receive the same admin events.

---

## End of the test suite

If you've run scenarios 01–08 in order, you've covered:

- All auth flows (login, logout, password reset, set password, non-admin guard)
- Brand CRUD + billing + Stripe Customer
- Creator CRUD + channels + Stripe Connect onboarding
- Campaign CRUD + line items + platform fee
- Full status lifecycle including invalid-transition blocks
- Invoice creation, finalization, payment, webhook
- Payout release (manual, auto, deferred), self-billed invoice issuance and retry
- User management, platform settings, notifications

For partial coverage on a tight schedule, the smoke set is **01, 04, 06, 07** — that exercises the full money path end-to-end.
