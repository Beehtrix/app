---
phase: 1
status: in-progress
---

# Authentication

Role-based authentication system using BetterAuth with Prisma adapter and MongoDB.

## Overview

Authentication is the foundation of the Eggflame platform, supporting three user types:

- **Admin** - Eggflame staff who manage the platform
- **Brand** - Companies running marketing campaigns
- **Creator** - Content creators (invite-only registration)

## Implementation

### Server Configuration

**File:** [`src/lib/auth.ts`](../../src/lib/auth.ts)

```typescript
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { admin, organization } from "better-auth/plugins";
```

**Key Features:**

- Prisma adapter with MongoDB provider
- Email/password authentication
- Admin plugin for user management
- Organization plugin for brand/creator entities
- Custom role field (admin, brand, creator)
- Rate limiting (10 requests/minute)
- 7-day session expiry

### Client Configuration

**File:** [`src/lib/auth/client.ts`](../../src/lib/auth/client.ts)

React hooks for authentication:

- `signIn`
- `signUp`
- `signOut`
- `useSession`
- `getSession`

### API Routes

**File:** [`src/app/api/auth/[...all]/route.ts`](../../src/app/api/auth/[...all]/route.ts)

All auth endpoints available at `/api/auth/*`

### Route Guards

**File:** [`src/lib/auth/helpers.ts`](../../src/lib/auth/helpers.ts)

Three composable server-side guards that chain together. Each builds on the previous one and calls `redirect()` if the user doesn't meet the requirement:

| Guard            | Requirement                  | Redirects to  |
| ---------------- | ---------------------------- | ------------- |
| `requireAuth()`  | User is logged in            | `/login`      |
| `requireAdmin()` | Above + user role is `admin` | 404 Not Found |

**Auth Flow:**

```
Not logged in → /login
Logged in, Brand, Org not complete → /onboarding
Logged in, Creator, Org not complete → /onboarding
Everything complete → /dashboard
```

**Usage in pages:**

| Page          | Guard used                   |
| ------------- | ---------------------------- |
| `/` (root)    | `requireOrgOnboarded()`      |
| `/dashboard`  | `requireOrgOnboarded()`      |
| `/onboarding` | `requireAuth()`              |
| `/admin/*`    | `requireAdmin()` (in layout) |

Client-side forms (`login-form`, `verify-otp-form`) redirect to `/` on success and let the server resolve the correct destination.

## User Roles

| Role      | Description      | Registration      |
| --------- | ---------------- | ----------------- |
| `admin`   | Eggflame staff   | Manual/Seed only  |
| `brand`   | Company accounts | Hidden signup URL |
| `creator` | Content creators | Invite-only       |

## Database Schema

**Models:** User, Session, Account, Verification

See [`prisma/schema.prisma`](../../prisma/schema.prisma) for full schema.

## Environment Variables

```bash
BETTER_AUTH_SECRET=your-secret-key
BETTER_AUTH_URL=http://localhost:3000
```

## What's Done

- [x] BetterAuth setup with Prisma adapter
- [x] Admin plugin configuration
- [x] Organization plugin configuration
- [x] API routes
- [x] Client hooks
- [x] Database schema
- [x] UI components (login, signup forms)
- [x] Invite system for creators
- [x] Onboarding flows
- [x] Email verification setup
- [x] Composable route guards
