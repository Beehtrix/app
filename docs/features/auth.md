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

**Key Features:**

- Prisma adapter with MongoDB provider
- Email/password authentication
- `admin()` plugin for user management
- `apiKey()` plugin — Bearer token auth for the Hono API (100 requests/day rate limit)
- `organization()` plugin — brand/creator/admin org types, Stripe resources auto-created on org creation
- `emailOTP()` plugin — invite-only sign-in via email OTP (sign-up disabled)
- `nextCookies()` plugin — Next.js cookie handling
- Global rate limiting: 10 requests/minute (disabled when `DISABLE_RATE_LIMIT=true`)
- 7-day session expiry

### Client Configuration

**File:** [`src/lib/auth-client.ts`](../../src/lib/auth-client.ts)

React hooks for authentication, exported from `authClient`:

- `signIn`, `signUp`, `signOut`, `useSession`, `getSession`
- `adminClient()` — admin management
- `organizationClient()` — org management with inferred additional fields
- `emailOTPClient()` — OTP sign-in
- `apiKeyClient()` — API key management

### API Routes

**File:** [`src/app/api/auth/[...all]/route.ts`](../../src/app/api/auth/[...all]/route.ts)

All auth endpoints available at `/api/auth/*`

### Route Guards

**File:** [`src/lib/auth-helpers.ts`](../../src/lib/auth-helpers.ts)

Composable server-side guards that chain together. Each calls `redirect()` or `notFound()` if the user doesn't meet the requirement:

| Guard              | Requirement                                          | On failure         |
| ------------------ | ---------------------------------------------------- | ------------------ |
| `requireAuth()`    | User is logged in                                    | Redirect `/login`  |
| `requireBrand()`   | Above + org type is `brand` + `onboardingComplete`   | 404 or `/onboarding` |
| `requireCreator()` | Above + org type is `creator` + `onboardingComplete` | 404 or `/onboarding` |
| `requireAdmin()`   | `requireAuth()` + user role is `admin`               | 404 Not Found      |

`requireBrand()` injects `ctx.stripeCustomer`; `requireCreator()` injects `ctx.stripeAccount`.

**Auth Flow:**

```
Not logged in → /login
Logged in, wrong org type → 404
Logged in, onboardingComplete: false → /onboarding
Everything complete → /dashboard
```

**Usage in pages:**

| Page            | Guard used                      |
| --------------- | ------------------------------- |
| `/dashboard`    | `requireBrand()` / `requireCreator()` |
| `/onboarding`   | `requireAuth()`                 |
| `/admin/*`      | `requireAdmin()` (in layout)    |

Client-side forms (`login-form`, `verify-otp-form`) redirect to `/` on success and let the server resolve the correct destination.

## User Roles

| Role      | Description      | Registration      |
| --------- | ---------------- | ----------------- |
| `admin`   | Eggflame staff   | Manual/Seed only  |
| `brand`   | Company accounts | Hidden signup URL |
| `creator` | Content creators | Invite-only       |

## Database Schema

**Models:** User, Session, Account, Verification, Organization

Organization additional fields:

| Field               | Type                              | Notes                  |
| ------------------- | --------------------------------- | ---------------------- |
| `type`              | `"brand" \| "creator" \| "admin"` | Required, defaults to `"creator"` |
| `onboardingComplete`| boolean                           | Optional               |
| `stripeCustomerId`  | string                            | Optional, brands only  |
| `stripeAccountId`   | string                            | Optional, creators only |
| `billingAddress`    | JSON                              | Optional               |
| `taxId`             | string                            | Optional               |
| `approvalStatus`    | `"pending" \| "approved" \| "rejected"` | Optional        |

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
