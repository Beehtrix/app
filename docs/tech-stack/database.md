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

### BetterAuth Models

- **User** - Authentication and profile data
- **Session** - User sessions
- **Account** - OAuth accounts
- **Verification** - Email verification tokens
- **Organization** - Brand/creator organizations
- **Member** - Organization memberships
- **Invitation** - Organization invitations

### Application Models

All core application models are fully implemented:

- **Campaign** - Marketing campaigns with status lifecycle (draft → active → completed), brand/creator associations, budget, dates, brief
- **Deliverable** - Individual content pieces within campaigns, with status tracking (pending/draft/submitted/revision/approved/published), due dates, creator and channel associations
- **Channel** - Creator social media platforms (LinkedIn, YouTube, Substack, etc.) with handles and URLs
- **Invoice** - Thin mapping to Stripe Invoices, linked to a brand and campaign. Financial data fetched live from Stripe.
- **Payout** - Thin mapping to Stripe Transfers, with `platformFeeRate` snapshot. One payout per campaign (unique constraint). `stripeTransferId` is null until released.
- **Apikey** - BetterAuth API key plugin model for Bearer token authentication on the REST API

### Enums

```prisma
enum OrganizationType {
  brand
  creator
}

enum ApprovalStatus {
  pending
  approved
  rejected
}

enum CampaignStatus {
  draft
  active
  completed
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
