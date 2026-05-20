# 02 — Brands

## Goal

Verify the full brand CRUD path: create, list, detail page tabs (Overview / People / Campaigns / Billing), edit, billing-info save with Stripe Customer creation, and currency-lock UI.

## Preconditions

- 01-auth passed; you can log in as admin.
- Stripe CLI forwarder running (`stripe listen --forward-to localhost:3000/api/stripe/webhook`).
- Stripe test dashboard open in Window B at https://dashboard.stripe.com/test/customers.

## Test data

Use the values below or adjust to anything that doesn't collide with brands already in your DB.

| Field          | Value                                          |
| -------------- | ---------------------------------------------- |
| Brand name     | `Acme Test`                                    |
| Owner name     | `Acme Owner`                                   |
| Owner email    | a fresh address, e.g. `acme-owner@example.com` |
| Billing email  | (leave blank — should default to owner)        |
| Currency       | EUR                                            |
| Address line 1 | `1 Test Street`                                |
| City           | `Amsterdam`                                    |
| Postal code    | `1011AA`                                       |
| Country        | Netherlands                                    |
| Payment terms  | 30                                             |
| Tax ID         | `NL123456789B01`                               |

If "Acme Test" already exists, append your initials or a number.

---

## A. Create — happy path

1. **Do:** From `/admin`, click **Brands** in the left sidebar.
   **Expect:** Lands on `/admin/brands`. Page heading "Brands" with description "Manage your brands and users." A data table below; an "Add brand" button at the top right of the toolbar.
2. **Do:** Click **Add brand**.
   **Expect:** Navigates to `/admin/brands/new`. A full-page form (NOT a dialog). At the top: a back link "← Brands", an inline-editable title placeholder "Untitled brand". Below: an OWNER section, then a BILLING section. A sticky footer at the bottom with "Discard" and a disabled **"Create brand"** button.
3. **Do:** Click the title placeholder and type your brand name.
4. **Do:** Fill OWNER — Owner name + Owner email.
   **Expect:** After tabbing out of Owner email, the Billing email field auto-fills with the same address.
5. **Do:** Fill BILLING — leave Billing email as-is. Currency = **EUR**. Then Address line 1 / City / Postal code / Country / Payment terms / Tax ID per the table.
   **Expect:** Sticky footer status flips from "Fill in N required fields…" to "Ready to create — saved as draft on this device". **Create brand** becomes enabled.
6. **Do:** Click **Create brand**.
   **Expect:** Button shows a spinner briefly. Toast "Brand created". Redirect to `/admin/brands/<id>` (the new brand's detail page).
7. **Expect (Window B):** Refresh https://dashboard.stripe.com/test/customers. A new Customer with your brand name appears, email matching the billing email. Open it — Metadata should include `currency: EUR` and `brand_id` matching the URL `<id>`.

---

## B. Detail page — tab structure

1. **Do:** Still on `/admin/brands/<id>`. Inspect the tab strip below the entity header.
   **Expect:** Four tabs: **Overview**, **People** (count badge — should show 1 for the owner), **Campaigns** (badge — 0 for a new brand), **Billing**. Default tab is Overview.
2. **Do:** Click **Overview** if not already active.
   **Expect:** An edit-organization form (name + slug) and below a Separator then a Danger Zone with a delete card.
3. **Do:** Click **People**.
   **Expect:** A data table with the owner listed as the single member. No pending invitations.
4. **Do:** Click **Campaigns**.
   **Expect:** An empty data table.
5. **Do:** Click **Billing**.
   **Expect:** A Stripe billing card showing: billing email, address, tax ID, currency (EUR), payment terms (30 days), an `autoFinalizeInvoices` toggle (off by default), and a Stripe Customer status row with the `cus_…` id.

---

## C. Edit profile (name + slug)

1. **Do:** On the Overview tab, change the brand name (e.g. append " Renamed"). Click **Save**.
   **Expect:** Toast. Page title and breadcrumb update. Refresh — the name persists.
2. **Do:** Change it back.

---

## D. Edit billing — change payment terms

1. **Do:** Billing tab. Change Payment terms from 30 to 45. Click **Save**.
   **Expect:** Toast. Reload — `45` persists.
2. **Do:** Change back to 30 and save.

---

## E. Currency lock — happens after first finalized invoice

This is properly exercised in [06-invoices.md](./06-invoices.md). For now, verify only that **before any invoice is finalized**, the Currency field is editable. Change it to USD, save, change back to EUR. Both saves must succeed with no "Locked" message.

---

## F. Toggle `autoFinalizeInvoices`

1. **Do:** Billing tab. Toggle "Auto-finalize invoices" ON. Save.
   **Expect:** Toast. Reload — toggle is still ON.
2. **Do:** Toggle back OFF. Save. (Off is the baseline downstream scenarios assume.)

---

## G. Add a second brand (for downstream scenarios)

Repeat section A with a different name (e.g. `Beta Test`) and a different owner email. [04-campaigns-structure.md](./04-campaigns-structure.md) uses two brands.

---

## Failure modes

### F1. Required-field validation

1. **Do:** Visit `/admin/brands/new`, type a name only, then try clicking **Create brand**.
   **Expect:** Button is disabled. Sticky footer status reads "Fill in N required fields to create". No network request.

### F2. Invalid email format

1. **Do:** Enter Owner email `not-an-email`. Tab out.
   **Expect:** Inline field error.

### F3. Discard with dirty form

1. **Do:** On `/admin/brands/new`, type a brand name, then click **Discard** in the sticky footer.
   **Expect:** An AlertDialog "Discard \<name\>?" with "Keep editing" / "Discard changes" buttons. Click **Discard changes** → navigates back to `/admin/brands`, the localStorage draft is cleared.

### F4. Draft restore

1. **Do:** Start a new brand. Fill some fields. Refresh the page (Cmd+R) before submitting.
   **Expect:** On reload, a success toast "Restored your unsaved brand" appears with a "Discard" action. The form pre-fills with what you typed.

### F5. Duplicate owner email

1. **Do:** Try creating another brand with the same owner email used in section A.
   **Expect:** Submission fails with a toast error (server rejects the duplicate user). The form remains filled.

---

## Cleanup

- Leave both brands in place — downstream scenarios reference them.
- Stripe test-mode customers can stay; they don't accrue cost.

## Notes

- The brand form uses a **localStorage draft** that survives refresh. If you bail out mid-test and come back, you'll see the restore toast.
- The "Add brand" CTA only appears on `/admin/brands` (not on the brand detail page).
