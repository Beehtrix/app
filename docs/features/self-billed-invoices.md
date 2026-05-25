# Self-Billed Creator Invoices

Related: [`payouts.md`](./payouts.md) (the lifecycle step that triggers issuance) · [`creator-stripe-setup.md`](./creator-stripe-setup.md) (the connected account this issues against) · [`database.md`](../tech-stack/database.md) (`SelfBilledInvoice` model).

Each released creator payout produces a self-billed invoice issued via the Stripe Invoicing API on the creator's connected account. The supplier is the creator (issuer of record on Stripe); the customer is Eggflame's legal entity. Stripe assigns the invoice number per connected account, hosts the PDF, and gives Eggflame a hosted URL.

This decouples the brand-side `Invoice` model (how the brand pays the platform) from the creator-side `SelfBilledInvoice` model (proof-of-expense for each payout). Their lifecycles, recipients, and field sets stay independent — see PRD #87 § Schema delta, story 24.

For the shape of the connected account itself (configurations, capabilities, what `stripeVerified` means), see [`creator-stripe-setup.md`](./creator-stripe-setup.md).

## Model

`SelfBilledInvoice` (`src/features/self-billed-invoices/`):

| Field                    | Purpose                                                |
| ------------------------ | ------------------------------------------------------ |
| `stripeInvoiceId`        | Unique. Invoice id on the connected account.           |
| `stripeAccountId`        | Connected account that owns the invoice.               |
| `payoutId`               | Unique. One self-billed invoice per payout.            |
| `campaignId` / `creatorId` | Denormalized for indexed queries.                    |
| `stripeInvoiceNumber`    | Stripe-assigned sequential number (per connected account). |
| `stripeInvoiceStatus`    | Stripe invoice status (`paid`, `open`, …).             |
| `stripeInvoiceAmount`    | Cents in the **creator's settlement currency** (what Stripe credited via the Transfer). |
| `stripeInvoiceCurrency`  | ISO 4217 lowercase, the creator's settlement currency. |
| `stripeInvoiceHostedUrl` | Stripe-hosted invoice page.                            |
| `stripeInvoicePdf`       | Stripe-hosted PDF.                                     |
| `stripeInvoicePaidAt`    | When Stripe marked the invoice paid.                   |

`Payout.selfBillingStatus` (`pending` / `issued` / `failed`) tracks whether the self-billed invoice has been generated for that payout.

## Module layout

The feature is split into orchestrators (decisions, control flow) and wrappers (Stripe SDK + Prisma calls). Orchestrators are tested through mocked wrappers; wrappers are thin enough to verify by reading.

| Module | Role |
| ------ | ---- |
| `src/features/self-billed-invoices/issue-for-payout.ts` | Top-level orchestrator: loads payout, validates preconditions, calls `ensurePlatformBuyerCustomer`, calls `issueSelfBilledInvoice`, flips `selfBillingStatus` to `issued`, best-effort tags the Transfer. |
| `src/features/self-billed-invoices/issue.ts` | Issuance orchestrator: takes a pre-resolved `buyerCustomerId` + payout/campaign/creator/line-item, runs the 4-step Stripe dance, persists the `SelfBilledInvoice` row. Idempotent by `payoutId`. |
| `src/features/self-billed-invoices/stripe.ts` | Wrappers for `invoiceItems.create`, `invoices.create`, `invoices.finalizeInvoice`, `invoices.pay`. Each takes a pre-built idempotency key. |
| `src/features/self-billed-invoices/db.ts` | Wrappers for `findSelfBilledInvoiceByPayoutId` and `createSelfBilledInvoice`. |
| `src/features/creators/buyer-customer.ts` | `ensurePlatformBuyerCustomer` — cache-check, refresh-email-or-create, persist. Idempotency keyed on `creatorId`. |
| `src/features/creators/stripe.ts` | Wrappers for `customers.create` / `customers.update` on a connected account, plus the `BuyerCustomerProfile` shape. |

## Failure recovery

When the Stripe Transfer succeeds but the self-billed invoice step fails, the release action flips `Payout.selfBillingStatus` to `failed` and emits a `self_billing_failed` admin notification (via `emitAdminEvent`). On the campaign page's payouts list, a "Retry self-billed invoice" button appears next to any payout in that state. The button calls `adminRetrySelfBilledInvoiceAction` (`src/features/self-billed-invoices/actions/admin-retry.ts`), which:

1. Asserts `selfBillingStatus === "failed"` and `stripeTransferId` is set — never re-runs the Transfer.
2. Delegates to `issueForPayout({ payoutId })`. Idempotency keys derive from `payoutId` (issuance) and `creatorId` (buyer customer), so double-clicks are safe — the buyer-customer ensure returns the cached id, and the issuance call short-circuits to the existing `SelfBilledInvoice` row if one was persisted.
3. On success, `issueForPayout` has already flipped `selfBillingStatus` to `issued`. On failure, the action leaves the status at `failed` so the row is still retryable.

## Issuance orchestrator

`issueSelfBilledInvoice(input)` in `src/features/self-billed-invoices/issue.ts` takes a payout, campaign, creator, line item, and a pre-resolved `buyerCustomerId` (caller obtains via `ensurePlatformBuyerCustomer`) and:

1. Creates an invoice item and an invoice on the connected account in the **creator's settlement currency** (the currency and cents amount that landed on the connected account per the Transfer's expanded `destination_payment` — `Payout.creatorCurrency` / `Payout.creatorCurrencyAmount`), with:
   - `issuer: { type: "self" }` (self-billing posture).
   - `paid_out_of_band: true` at the pay step (funds moved via the Stripe Transfer).
   - **No `on_behalf_of`** — the call is made WITH the Stripe-Account header set to the connected account, which already identifies that account as the issuer. Setting `on_behalf_of` to the same account makes Stripe reject the request with `The 'on_behalf_of' param cannot be set to your own account.`
   - **`pending_invoice_items_behavior: "include"` on `invoices.create`** — in recent API versions the default for standalone (non-subscription) invoices is `exclude`, which silently produces an empty €0 invoice (Stripe then auto-marks zero-amount invoices `paid` on finalize). Without this flag the pre-created invoice item is never pulled in.
   - Line item description prefixed with the campaign reference (`[<ref>] <description>`) — see `formatSelfBilledLineDescription`.
   - Footer text picked by `selfBilledInvoiceFooter`:
     - **EU VAT-registered businesses** (creator has `taxId` and `taxCountry` is in the EU): legal "Self-billing" mention plus reverse-charge text (Article 196 of Council Directive 2006/112/EC).
     - **Everyone else** (non-EU, or no tax id): "Outside scope of EU VAT".
2. Finalizes and pays the invoice out-of-band. The pay step is skipped automatically if the finalized invoice is already `paid` (Stripe does this for zero-amount invoices) so we don't blow up with `Invoice is already paid`.
3. Persists the `SelfBilledInvoice` row with the denormalized Stripe fields.

## Buyer customer

`ensurePlatformBuyerCustomer({ creator, platform })` in `src/features/creators/buyer-customer.ts` resolves the connected-account Stripe `Customer` that represents Eggflame-the-platform as the buyer on a given creator's account. Lazy-created on first use (using platform legal name, address, tax id from the `Platform` row) and cached on `Creator.stripeBuyerCustomerId`. On subsequent calls it refreshes the customer's email (cached customers may pre-date the `contactEmail` requirement). Throws if the creator has no `stripeAccountId` or the platform has no `contactEmail`.

### Prerequisites on the Platform row

`Platform.contactEmail` must be set before any self-billed invoice can be issued. Stripe rejects `invoices.create` with `collection_method: send_invoice` if the buyer customer has no email. `ensurePlatformBuyerCustomer` throws an early, explicit error if the field is null. Configure it in **Admin → Settings → Billing contact email**.

### Idempotency

Each Stripe call uses a stable key. Issuance calls (`invoiceItems.create`, `invoices.create`, `finalizeInvoice`, `pay`) are keyed `payout-<id>-<step>`; the buyer-customer create is keyed `creator-<id>-buyer-customer` (since the buyer customer is per-creator, not per-payout). Retrying with the same `payoutId` replays cached successes per step (`idempotent-replayed: true`) and resumes execution at the first step that didn't reach Stripe. Stripe does not cache transient failures (5xx, network errors), so those re-execute naturally. The only hostile case is a cached 4xx after the underlying data was fixed — but the validations that can 4xx (missing platform email, missing creator tax/currency data) are either patched defensively inside `ensurePlatformBuyerCustomer` (email refresh on cached customer) or rejected by `issueForPayout`'s precondition checks before any Stripe call runs. Persistence-layer idempotency on `SelfBilledInvoice.payoutId` ensures we never double-record.

### What you'll see on the connected account in Stripe after a successful issuance

Under the Stripe Connect dashboard for the creator account → **Payments** tab:

- One **Succeeded** row tagged `Paid out of band` with description `Out of band payment for invoice <number>` — this is the self-billed invoice's ledger entry. No real money moves through this row; it just proves the invoice is paid.
- One **Succeeded** row showing the platform's `acct_…` and a `py_…` reference — this is the actual Stripe Transfer landing on the creator's connected account (real money movement). It comes from the payout-release step, not the invoicing step.
- Possibly a **Canceled** row if a prior issuance attempt failed mid-flow before this fix landed — cosmetic residue, no money moved, safe to ignore.

Under the **Invoices** tab there's a single Paid invoice per payout (`EFAOMENI-…` style number, sequential per connected account).

## Pure modules

- `isEuCountry(iso2)` — pinned by `eu-countries.test.ts`. Source for the 27-country list is the EU's official member-state list. Case-insensitive; nullish input is treated as "not EU".
- `formatSelfBilledLineDescription(campaign, lineItem)` — pinned by `line-description.test.ts`. Prefixes with `campaign.referenceId`, falling back to `campaign.id` when no referenceId is set so the bracket prefix is never empty.
