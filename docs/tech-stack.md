# Tech Stack & Folder Structure

## Tech Stack

### Framework & Runtime

- **Next.js 16** — App Router, Turbopack for dev server
- **Node.js 22 LTS** — current LTS line
- **pnpm** — package manager
- **TypeScript** — strict mode
- **Docker** — multi-stage build, `standalone` output mode for minimal image → Google Cloud Run

### UI & Styling

- **shadcn/ui** — Radix-based component primitives (src/components/ui/)
- **Tailwind CSS** — utility-first styling
- **Lucide React** — icon library
- **sonner** — toast notifications

### Data & State

- **MongoDB** — database
- **Prisma** — ORM, TypeScript config (`prisma.config.ts`), `db:push` (no migrations), custom output to `generated/`
- **React context + hooks** — client-side state (no Zustand/Jotai)
- **RSC + Server Actions** — server-state fetching and mutations (no TanStack Query/SWR)
- **next-safe-action** — universal Server Action wrapper with auth/validation middleware
- **React Hook Form + Zod** — form handling and validation
- **TanStack Table** — headless data tables (sorting, filtering, pagination, column visibility)

### Auth

- **BetterAuth** — email/password for admin/brand login, magic link for invite-based creator signups
- **Middleware + per-action checks** — Next.js middleware for route-level RBAC, next-safe-action middleware for action-level auth
- **Roles**: `admin`, `user` (with organization type discriminating brand vs creator)

### API

- **Hono** — REST API at `/api/*` via Next.js catch-all route handler
- **zod-openapi** — validation + auto-generated OpenAPI spec
- **Static API key auth** — for external API consumers
- **Shared Zod schemas** — defined once in `src/features/*/schemas/`, used in both Server Actions and Hono routes

### Integrations

- **Stripe** (official `stripe` npm package) — Connect Express (creator payouts), Invoicing (brand billing), webhooks
- **Google Cloud Storage** (`@google-cloud/storage`) — file uploads via Server Action → GCS SDK, signed URLs for secure access
- **Scaleway SDK** — transactional email in production
- **React Email** — email templates as React components (`src/emails/`)
- **Google Cloud Scheduler** — cron for deadline reminder jobs (hits API endpoint on Cloud Run)

### Rich Text

- **Tiptap** — headless ProseMirror-based editor for threaded comments (bold, italic, links, lists)

### Dates

- **date-fns** — modular, tree-shakeable date utilities

### Logging

- **Pino** — structured JSON logger (`src/lib/logger.ts`)

### Testing

- **Playwright** — e2e tests only, port 3001, single worker, `DISABLE_RATE_LIMIT=true`

### Environment

- **No env validation library** — direct `process.env` access
- **Biome** — linting and formatting (2-space indent, unused imports are errors)

---

## Folder Structure

```
app/
├── (auth)/                          # Auth routes (no portal layout)
│   ├── login/page.tsx
│   ├── brand-signup/page.tsx        # Hidden brand registration URL
│   ├── forgot-password/page.tsx
│   ├── reset-password/page.tsx
│   ├── set-password/page.tsx
│   └── magic-link-callback/         # Magic link verification landing
│
├── admin/                           # Admin portal (prefix-based)
│   ├── layout.tsx                   # Admin sidebar + top bar
│   ├── page.tsx                     # Admin root (no /admin/dashboard)
│   ├── loading.tsx
│   ├── campaigns/
│   │   ├── page.tsx                 # Campaign list + data table
│   │   ├── loading.tsx
│   │   └── [id]/
│   │       ├── page.tsx             # Campaign detail (overview, deliverables, edit tabs)
│   │       └── loading.tsx
│   ├── brands/
│   │   ├── page.tsx                 # Brand list
│   │   ├── loading.tsx
│   │   └── [id]/
│   │       ├── page.tsx             # Brand detail
│   │       └── loading.tsx
│   ├── creators/
│   │   ├── page.tsx                 # Creator list
│   │   ├── loading.tsx
│   │   └── [id]/
│   │       ├── page.tsx             # Creator detail
│   │       └── loading.tsx
│   ├── users/
│   │   ├── page.tsx                 # User list
│   │   └── [id]/page.tsx            # User detail
│   ├── invoices/
│   │   ├── page.tsx                 # Global invoices table
│   │   ├── loading.tsx
│   │   └── [id]/
│   │       ├── page.tsx             # Invoice detail + release payout
│   │       └── loading.tsx
│   ├── payouts/
│   │   ├── page.tsx                 # Global payouts table + bulk release
│   │   └── loading.tsx
│   └── settings/page.tsx
│
├── dashboard/                       # Shared dashboard (parallel routes for brand + creator)
│   ├── layout.tsx                   # Auth check, org-type detection, sidebar
│   ├── @brand/                      # Brand portal slot
│   │   ├── layout.tsx
│   │   ├── page.tsx                 # Brand dashboard (stats, campaigns, invoices)
│   │   ├── loading.tsx
│   │   ├── default.tsx
│   │   └── invoices/page.tsx        # Brand invoices
│   └── @creator/                    # Creator portal slot
│       ├── layout.tsx
│       ├── page.tsx                 # Creator dashboard (stats, campaigns, payouts)
│       ├── loading.tsx
│       ├── default.tsx
│       └── payouts/page.tsx         # Creator payouts
│
├── api/
│   ├── auth/[...all]/route.ts       # BetterAuth catch-all
│   └── [[...route]]/route.ts        # Hono catch-all (composes feature routes)
│
├── layout.tsx                       # Root layout
├── page.tsx                         # Landing redirect
├── global-error.tsx
└── not-found.tsx

src/
├── api/                             # Hono REST API layer
│   ├── app.ts                       # OpenAPIHono app setup
│   ├── routers.ts                   # Composes feature routes
│   ├── middleware/                   # API middleware (auth, scope)
│   │   ├── auth.ts
│   │   └── scope.ts
│   ├── routes/                      # Feature-specific route handlers
│   │   ├── campaigns.ts
│   │   ├── deliverables.ts
│   │   ├── channels.ts
│   │   ├── organizations.ts
│   │   └── users.ts
│   └── utils/
│       └── validate-response.ts
│
├── features/                        # Feature-based domain modules
│   ├── auth/
│   │   ├── db.ts                    # User/session queries
│   │   ├── actions/                 # Login, password, admin user mgmt
│   │   ├── schemas/                 # Auth + user response schemas
│   │   └── components/              # Login form, admin user views
│   ├── brands/
│   │   ├── actions/                 # Brand signup
│   │   ├── schemas/
│   │   └── components/              # Signup form, admin views, dashboard cards
│   ├── campaigns/
│   │   ├── db.ts                    # Campaign + deliverable queries + dashboard stats
│   │   ├── status.ts                # Status transition logic (client-safe)
│   │   ├── actions/                 # Brand campaign, creator deliverable, admin actions
│   │   ├── schemas/                 # Input + API response schemas (campaign + deliverable)
│   │   └── components/              # Admin campaign views, detail tabs
│   ├── channels/
│   │   ├── db.ts
│   │   ├── actions/                 # Creator + admin channel actions
│   │   ├── schemas/                 # Input + API response schemas
│   │   └── (no components yet)
│   ├── creators/
│   │   ├── stripe.ts                # Stripe Connect account helpers
│   │   └── components/              # Admin views, dashboard cards
│   ├── developer/
│   │   ├── db.ts                    # API key queries
│   │   ├── actions/                 # API key toggle, delete
│   │   └── components/              # API keys table
│   ├── organizations/
│   │   ├── db.ts
│   │   ├── actions/                 # Profile update, admin CRUD, members, billing
│   │   ├── schemas/                 # Input + API response schemas
│   │   └── components/              # Admin org views, Stripe billing/account cards
│   ├── invoices/
│   │   ├── db.ts                    # Invoice DB queries + Stripe enrichment
│   │   ├── stripe.ts                # Stripe Invoice helpers
│   │   ├── campaign-invoice.ts      # Auto-invoice + payout orchestration on campaign creation
│   │   ├── actions/                 # Admin invoice creation
│   │   ├── schemas/
│   │   └── components/              # Admin + dashboard invoice tables
│   ├── payouts/
│   │   ├── db.ts                    # Payout DB queries + Stripe enrichment
│   │   ├── stripe.ts                # Stripe Transfer helpers
│   │   ├── actions/                 # Release, bulk release, CSV export
│   │   ├── schemas/
│   │   └── components/              # Admin + dashboard payout tables
│   ├── onboarding/
│   │   └── components/              # (empty — planned)
│   ├── comments/                    # (planned — Month 4)
│   ├── notifications/               # (planned — Month 4)
│   └── webhooks/                    # (planned — Stripe webhook handler)
│
├── components/                      # Shared UI components
│   ├── ui/                          # shadcn/ui primitives
│   ├── shared/
│   │   ├── confirm-dialog.tsx
│   │   ├── empty-state.tsx
│   │   ├── stat-card.tsx
│   │   ├── status-badge.tsx
│   │   ├── export-csv-button.tsx
│   │   ├── panel-dialog.tsx
│   │   ├── page-transition.tsx
│   │   ├── brand/                   # Logo assets
│   │   ├── icons/                   # Social platform SVGs
│   │   ├── providers/               # Theme provider
│   │   ├── navigation/              # Sidebar, breadcrumbs, nav-user, mode toggle
│   │   ├── admin/                   # Admin navigation, shared components, dashboard
│   │   └── entity-modal/            # Reusable entity creation modal
│
├── lib/                             # Shared utilities & singletons
│   ├── auth.ts                      # BetterAuth config + helpers
│   ├── auth-client.ts               # BetterAuth React client
│   ├── auth-helpers.ts              # Route guards (requireAuth, requireBrand, etc.)
│   ├── prisma.ts                    # Prisma client singleton
│   ├── stripe.ts                    # Stripe client singleton
│   ├── safe-action.ts               # next-safe-action client with auth middleware chains
│   ├── email.ts                     # Email sending (Scaleway prod, logger dev)
│   ├── logger.ts                    # Pino structured logger
│   ├── utils.ts                     # General utilities
│   ├── format.ts                    # Formatting helpers
│   ├── csv.ts                       # CSV generation
│   ├── id.ts                        # ID utilities
│   ├── data-table.ts                # TanStack Table helpers
│   ├── parsers.ts                   # Parse utilities
│   └── compose-refs.ts              # React ref composition
│
├── emails/                          # React Email templates
│   ├── invitation-email.tsx         # Magic link invitation for creators
│   ├── reset-password-email.tsx     # Password reset link
│   ├── components/
│   │   └── email-layout.tsx         # Shared email layout
│   └── static/
│       └── logo.png                 # Email logo asset
│
generated/                           # Prisma client output
├── prisma/
│   └── ...

prisma/
├── schema.prisma                    # Prisma schema

prisma.config.ts                     # Prisma TypeScript config

docs/
├── prd/                             # Product requirement documents
├── plans/                           # Implementation plans
├── features/                        # Feature documentation
└── tech-stack/                      # Tech stack documentation

Dockerfile
biome.json
tailwind.config.ts
tsconfig.json
package.json
```

---

## Key Patterns

### Server Action pattern (universal)

All actions use next-safe-action with auth middleware:

```
src/features/{feature}/actions/{action-name}.ts
→ imports schema from src/features/{feature}/schemas/
→ uses safe-action client from src/lib/safe-action.ts
→ calls db functions from src/features/{feature}/db.ts
```

### API route pattern (Hono)

Feature-aligned Hono routes composed in catch-all:

```
src/api/routes/{feature}.ts → Hono route definitions (imports schemas from features)
src/api/routers.ts → composes all feature routes
app/api/[[...route]]/route.ts → Next.js catch-all handler
```

### Data flow

```
Page (RSC) → src/features/{feature}/db.ts → Prisma → MongoDB
Mutation → next-safe-action → src/features/{feature}/actions/ → db.ts → Prisma
API → Hono → zod-openapi validation → db.ts → Prisma
```
