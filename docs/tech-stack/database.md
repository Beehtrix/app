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

## Connection URLs

| Environment       | URL                                                                       |
| ----------------- | ------------------------------------------------------------------------- |
| Local development | `mongodb://localhost:27017/eggflame?replicaSet=rs0&directConnection=true` |
| Docker compose    | `mongodb://mongo:27017/eggflame?replicaSet=rs0&directConnection=true`     |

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

Pending implementation:

- **Campaign** - Marketing campaigns
- **Deliverable** - Individual content pieces
- **Channel** - Creator platforms

## Scripts

```bash
# Generate Prisma client
pnpm db:generate

# Push schema changes to database
pnpm db:push

# Open Prisma Studio
pnpm db:studio
```
