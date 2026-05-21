# Eggflame

Eggflame is a marketing agency that organizes influencer marketing campaigns for brands in the AI, data, and software field. This app is the internal operations console used to run that business.

---

## What This App Does Today

Eggflame today is an **admin-only ops console**. Brands and creators do not have portals or self-serve accounts — they are managed entities, not users of the app. Eggflame staff (admins) operate the platform on their behalf.

The only logged-in user type is **Admin** (Eggflame staff). The root route redirects non-admins to `/login`.

### Implemented Workflows

1. **Campaign Management** — Admins create campaigns for brands, add creator line items (description + amount), set a platform fee, and transition campaigns through a strict `draft → active → completed` lifecycle.

2. **Brand Invoicing** — On campaign activation, a Stripe Invoice is created on the brand's Stripe Customer for `sum(lineItems) + platformFeeAmount`. Optionally auto-finalized per brand setting. Status is tracked via Stripe webhooks.

3. **Creator Payouts** — One pending `Payout` row per line item is seeded at activation. On release (manual or auto), Eggflame creates a Stripe Transfer to the creator's Connect account, with full multi-currency settlement (brand currency → EUR → creator currency) read back from Stripe `BalanceTransaction` / `destination_payment` for reproducible margin tracking.

4. **Self-Billed Invoices** — On each successful payout, a self-billed invoice is issued on the creator's connected account for tax/proof-of-expense purposes.

5. **Notifications** — In-app notifications for admins covering invoice paid / past due, transfer failed, self-billing failed, creator verified.

For the broader Q1+Q2 2026 plan (content workflow, link tracking, contracts, creator/brand portals), see [`docs/roadmap.md`](docs/roadmap.md).

---

## Tech Stack

### Frontend

- **Next.js 16** (App Router, React Server Components, Turbo)
- **React 19**
- **TailwindCSS** — utility-first CSS
- **shadcn/ui** + **Radix UI** + **Base UI** — component primitives
- **React Hook Form** + **Zod** — forms and validation
- **TanStack Table** — data tables
- **nuqs** — URL query-state for filters

### Backend

- **Next.js Server Actions** via **next-safe-action** — all mutations
- **Prisma 6** — ORM
- **MongoDB** — primary database
- **Zod** — input validation

### Authentication

- **Better Auth** — email/password + magic-link plumbing, sessions, admin plugin, organization plugin

### Payments

- **Stripe Invoicing** — brand-side billing
- **Stripe Connect** — creator payouts (Transfers) and self-billed invoices on connected accounts

### Email

- **React Email** (templates) + **Scaleway SDK** (transactional send in prod; logger mock in dev)

### Tooling

- **Biome** — lint + format (2-space indent)
- **Vitest** — unit tests live alongside source as `*.test.ts`. Run with `pnpm test`.
- **Pino** — structured server logging (`src/lib/logger.ts`)
- **pnpm** — package manager

### DevOps

- **Docker** — containerization (`Dockerfile`, `docker-compose.yml`)

---

## Development Roadmap

See [`docs/roadmap.md`](docs/roadmap.md) for the Q1 + Q2 2026 plan, including the creator/brand portals, content workflow, link tracking, and contract management features that are **not** yet built.
