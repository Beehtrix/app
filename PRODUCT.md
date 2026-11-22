# Product

## Product Purpose

Eggflame is an influencer marketing agency for brands in AI, data, and software. This app is its internal operations console and creator portal. It replaces manual agency toil (invoicing, payout chasing, settlement bookkeeping) with auditable workflows where every money movement traces back to Stripe.

## Product Principles

1. **Financial truth is sacred**: every amount shown must trace to Stripe-verifiable records. Never display derived money numbers that cannot be reproduced.
2. **Lifecycle over freedom**: records move through explicit states with gates. The UI makes the current state and next legal transition obvious rather than offering every action everywhere.
3. **Two expert operators, not a crowd**: optimize for density, scanability, and speed for the two admins who run the business daily. No onboarding theater.
4. **Automate the toil, keep the judgment**: the system prepares and executes money movements, but admins decide (release payouts, sign off deliverables) unless they opt a creator into auto-release.
5. **Admin console first**: new capabilities land for admins before any external audience. Do not build speculative portal affordances into admin surfaces.

## Users and Scope Boundaries

- **Admins (`/admin`, 2 staff)**: primary operators. They create campaigns, invoice brands, approve deliverables, mint tracked links, and release payouts.
- **Creators (`/creator`)**: invite-only via email magic link, then password. They onboard to Stripe Connect, follow their campaigns and deliverable work status, download self-billed invoices for released payouts, and manage their profile and channels.
- **Brands are managed entities, not users**: brands have no portal login today. They touch the system only through the Stripe-hosted invoice page and transactional email. A brand portal is deferred until admin and creator workflows are complete.
- **Separate redirect service (`services/redirect/`)**: resolves tracked short links on `go.eggflame.com` with zero cookies, scripts, or request logging so links stay outside ePrivacy consent banners. `eggfla.me` is registered defensively only.
- **Separate accounting service (`Eggflame/accounting`)**: reconciles Stripe invoices, charges, and transfers into Moneybird on an hourly schedule with no shared database.
- **Domain mechanics live in [`docs/domain/`](./docs/domain/)**: read [`billing.md`](./docs/domain/billing.md), [`campaigns.md`](./docs/domain/campaigns.md), [`self-billed-invoices.md`](./docs/domain/self-billed-invoices.md), [`stripe-connect.md`](./docs/domain/stripe-connect.md), [`tracked-links.md`](./docs/domain/tracked-links.md), and [`api.md`](./docs/domain/api.md) for the rules of each domain.

## Glossary

| Term | Exact Meaning in Eggflame | Avoid (in UI, API, and new code) |
|---|---|---|
| **Organization** | A business entity represented by a sibling `Brand`, `Creator`, or `Platform` row linked by `organizationId` (no `type` discriminator column). | `user`, `account`, `tenant`, `client` |
| **Organization kind** | Whether an organization is a `brand` or a `creator`, derived from which sibling row exists. | `role`, `account type`, `user type` |
| **User** | A Better Auth login identity (`email`, session) that belongs to an organization or admin staff. | Mixing `User` with `Creator` or `Brand` |
| **Line item** (`CampaignLineItem`) | The commercial engagement on a campaign: one creator plus agreed amount in campaign currency. Locked once the campaign leaves `draft`. | Calling it a `deliverable` in billing or fee math |
| **Deliverable** | The 1:1 execution and sign-off record for a line item (`pending` / `approved` status, brief, published URL, channel, and tracked link). Gates payout release. | `task`, `post`, `submission`, or adding a `rejected` state |
| **Invoice** | The brand-side bill on Eggflame's platform Stripe account (`sum(lineItems) + creator VAT + platform fee`). One live invoice per campaign. | Confusing it with a creator's `Self-billed invoice` |
| **Self-billed invoice** | Proof-of-expense invoice issued on the creator's connected Stripe account (`issuer: self`, `paid_out_of_band: true`) when a payout is released. | `creator invoice`, `bill`, or showing it to brands |
| **Payout** vs **Release** | A `Payout` row is seeded as pending when a campaign activates. **Releasing** a payout executes the Stripe Connect Transfer and issues the self-billed invoice. | Calling a pending payout row a `transfer` before money moves |
| **Work status** (`/creator`) | Creator-facing deliverable and payout state: `Pending` (unapproved), `Processing` (approved, transfer not yet sent), `Paid` (transfer sent). | Exposing *why* a payout is `Processing` (never mention unpaid brand invoices to creators) |
| **Tracked link** vs **Not tracked** | A deliverable with a `TrackedLink` row (`go.eggflame.com/<slug>`) vs one without a row. Missing link renders as `"Not tracked"`, never `0 clicks`. | Coalescing an untracked deliverable to `0`, or allowing vanity slugs |
| **Filtered clicks** | Bot-filtered click count (`filteredClickCount`), the only click metric shown in surfaces or summed across a campaign. | Showing raw `clickCount` outside the admin bot-delta note, or ranking CPC across channels |
| **API key** | Organization-scoped read-only secret for `/api/v0` that belongs to the organization and never expires until revoked. | `token`, `access token`, `user key` |
