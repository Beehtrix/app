# Product Development Roadmap Q1 + Q2 2026

---

## Month 1: Create a stable base and something to build on

- Tech stack determined
  - Nextjs, RSC, Server Actions, Prisma, MongoDB, Shadcn UI, TailwindCSS, Stripe, Moneybird
  - Github Actions for CI/CD and Docker, VPS and Coolify (TBD) for deployment
  - See: [Config](./tech-stack/config.md), [Database](./tech-stack/database.md), [Docker](./tech-stack/docker.md), [UI Components](./tech-stack/ui.md)
- Authentication (BetterAuth)
  - We need admin access to manage users, organizations and campaigns
  - Creators are invite-only
  - Brands can register themselves but the signup url is hidden and sent to them via email
  - We create an onboarding flow for brands and creators
  - See: [Authentication Feature](./features/authentication.md)
- Basic and usable admin panel
- No deployments yet
- REST API that provides access to the core data models

### Core Data Models

| Model            | Description                                                                                                                            |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| **Campaign**     | Represents a marketing campaign, with period, budget, brief, with associated brand and creators                                        |
| **Deliverable**  | Like a LinkedIn post or a newsletter mention, with deadlines, extra instructions etc, with associated campaign and assigned to creator |
| **User**         | For logging in                                                                                                                         |
| **Organization** | Either brand or creator                                                                                                                |
| **Channel**      | Associated with creator, such as LinkedIn, Substack, YouTube - will be used later to collect metrics                                   |

---

## Month 2: Stripe Payout Handling

- Payout setup for content creators (via a Stripe connected account flow)
- Admin-controlled (manual) release of funds to creators when campaign deliverables are completed
- Basic payout status tracking via the portal (so the creator can see when they will be paid and if they've been paid)

---

## Month 3: Stripe Integration

- Create Stripe payment account
- Map transactions and invoices to Moneybird
- Brand billing setup
- Brands pay via Stripe invoices, where each invoice is associated with a campaign
- Generate invoice for brand from campaign information automatically
- Basic payment tracking in the portal (so the brand can see their invoices)

---

## Month 4: Moving Campaign Processes to the Portal

- Content creator draft copy / link upload
- Brand approval and revision requests
- Comments per deliverable
- Approval unlocks payout eligibility
- Automatic (email) notifications for various things like:
  - Deadlines approaching
  - Payouts being scheduled
  - A draft waiting for approval
  - A deliverable being published

---

## Month 5: Remove Manual Contract Creation & Chasing Signatures

- Terms & Conditions management
- Acceptance tracking
- Legal-safe audit logging

---

## Month 6: Links and Tracking

- Automatic link generation and click tracking
- Creators get an Eggflame link automatically that redirects to the link supplied by the brand (eggfla.me/abc123)
  - They should be able to supply one general link, or a specific link per deliverable if they want to do their own individual tracking
- Basic analytics in our portal accessible to brands and creators showing CTR

---

## Longer Term

- Metric collection from various channels of a creator to populate a media kit accessible to brands
- Automatic creator pricing based on these metrics
- Provide an (automatic) creator selection flow so brands can select preferred creators, our algorithm suggests suitable creators based on past performance, and we automate creators getting and accepting campaign requests
- Based on the above, we directly present the full price (including our margin) to the brand
