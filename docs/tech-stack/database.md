# Database

MongoDB database setup with Prisma ORM for data persistence.

## Overview

The application uses MongoDB as the primary database with Prisma as the ORM. The database runs in a Docker container with replica set configuration for transaction support.

## Configuration

### Prisma Setup

**File:** [`prisma/schema.prisma`](../../prisma/schema.prisma)

```prisma
generator client {
  provider = "prisma-client"
  output   = "../generated/prisma"
}

datasource db {
  provider = "mongodb"
  url      = env("DATABASE_URL")
}
```

**File:** [`prisma.config.ts`](../../prisma.config.ts)

### Prisma Client

**File:** [`src/lib/prisma.ts`](../../src/lib/prisma.ts)

```typescript
import { PrismaClient } from "@/generated/prisma/client";
const prisma = new PrismaClient();
```

## Database Models

### Better Auth Models

- **User** — authentication and profile data
- **Session** — user sessions
- **Account** — OAuth / password accounts
- **Verification** — email verification + password-reset tokens
- **Organization** — top-level org row; the domain subtype is held on a sibling model (`Brand`, `Creator`, or `Platform`)
- **Member** — organization memberships
- **Invitation** — organization invitations
- **Apikey** — Better Auth API key plugin model (currently used for internal scripts; no public REST API today)

### Domain organisation models

`Organization` is the Better Auth row; the per-type fields live on a dedicated sibling model linked by `organizationId`:

- **Brand** — billing info, payment terms, `currency`, `autoFinalizeInvoices`, `stripeCustomerId`. See [`admin-management.md`](../features/admin-management.md).
- **Creator** — `currency`, `payoutMode`, `stripeAccountId`, verification cache, tax fields. See [`admin-management.md`](../features/admin-management.md).
- **Platform** — Eggflame's own legal/tax identity; exactly one row in production. See [`admin-management.md`](../features/admin-management.md#platform-settings-adminsettings).

### Application models

- **Campaign** — marketing campaigns with status lifecycle (`draft → active → completed | cancelled`), brand link, snapshotted `currency`, `platformFeeAmount`, `brief`, `referenceId`. See [`campaigns.md`](../features/campaigns.md).
- **CampaignLineItem** — per-creator engagement line within a campaign; `amount` (cents in campaign currency), `description`, `creatorId`.
- **Channel** — creator social channels (`platform`, `handle`, `url?`, `followerCount?`). One row per channel, related to `Creator`. Replaced the earlier denormalized `platformMetadata` JSON column.
- **Invoice** — brand-side billing; thin mapping to Stripe Invoices with denormalized `stripeInvoice*` fields. See [`invoices.md`](../features/invoices.md).
- **Payout** — creator-side disbursement; thin mapping to Stripe Transfers with denormalized `stripeTransfer*` fields and `selfBillingStatus`. One per campaign line item; `stripeTransferId` is null until released. See [`payouts.md`](../features/payouts.md).
- **SelfBilledInvoice** — self-billed invoice issued on the creator's connected account per released payout. See [`self-billed-invoices.md`](../features/self-billed-invoices.md) and [`payouts.md`](../features/payouts.md).
- **Notification** — in-app notifications; role-targeted via `Platform` for admin events. See [`notifications.md`](../features/notifications.md).
- **FxRate** — cached ECB mid-market rates (one row per base currency) for the display-only estimated-payout conversion in the admin UI.

### Enums

```prisma
enum ApprovalStatus {
  pending
  approved
  rejected
}

enum CampaignStatus {
  draft
  active
  completed
  cancelled
}

enum ChannelPlatform {
  linkedin
  youtube
  substack
  instagram
  tiktok
  twitter
  other
}

enum NotificationType {
  invoice_paid
  invoice_past_due
  transfer_failed
  self_billing_failed
  creator_verified
  generic
}
```

### Composite Types

```prisma
type Address {
  line1      String
  line2      String?
  city       String
  state      String?
  postalCode String
  country    String
}
```

## Scripts

```bash
# Generate Prisma client
pnpm db:generate

# Push schema changes to database
pnpm db:push

# Open Prisma Studio
pnpm db:studio
```
