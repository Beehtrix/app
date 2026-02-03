# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Eggflame is a marketing agency platform for influencer marketing campaigns. It connects brands with content creators to run structured marketing campaigns. Three user types: **Brands** (companies), **Creators** (invite-only content creators), and **Admins** (Eggflame staff).

## Commands

```bash
pnpm dev              # Start Next.js dev server on port 3000
pnpm build            # Production build
pnpm lint             # Biome check (linting + formatting validation)
pnpm format           # Biome format (auto-fix)
pnpm db:generate      # Generate Prisma client (required after schema changes)
pnpm db:push          # Push schema changes to MongoDB
pnpm db:migrate       # Run Prisma migrations
pnpm db:studio        # Open Prisma Studio GUI
pnpm auth:generate    # Generate BetterAuth CLI files
pnpm test             # Run tests with vitest
```

Docker:

```bash
docker compose up -d       # Start app + MongoDB with replica set
docker compose down        # Stop services
docker compose down -v     # Stop and remove volumes
```

Test framework: **Vitest** is configured for testing.

## Architecture

### Tech Stack

- **Next.js 16** with App Router, React 19, React Compiler enabled, standalone output mode
- **TypeScript** with strict mode
- **MongoDB** via Prisma ORM (client generated to `./generated/prisma/`)
- **BetterAuth** for authentication (email/password, admin plugin, organization plugin)
- **Tailwind CSS v4** with Shadcn UI (radix-vega style, Lucide icons)
- **Biome** for linting and formatting (replaces ESLint + Prettier)
- **Vitest** for testing (unit & integration)
- **Pino** for logging (client & server)
- **pnpm** as package manager
- **Docker Compose** for local development (MongoDB 7 with replica set)

### Path Aliases

- `@/*` → `./src/*`
- `@/generated/*` → `./generated/*`

### Key Directories

- `src/app/` — Next.js App Router pages and API routes
- `src/components/ui/` — Shadcn UI components (do not edit directly; add new ones via `pnpm dlx shadcn@latest add <component>`)
- `src/lib/` — Core utilities: `auth.ts` (server auth config), `auth-client.ts` (client hooks), `prisma.ts` (DB client), `logger.ts` (Pino logger), `utils.ts` (cn helper)
- `src/hooks/` — React hooks
- `prisma/schema.prisma` — Database schema (MongoDB)
- `generated/prisma/` — Generated Prisma client (gitignored)

### Authentication Architecture

BetterAuth is configured in `src/lib/auth.ts` (server) and `src/lib/auth-client.ts` (client). The API catch-all route is at `src/app/api/auth/[...all]/route.ts`.

Key design decisions:

- Organizations represent both brands and creators, distinguished by a `type` field (`brand` | `creator` enum)
- Users cannot create organizations themselves (`allowUserToCreateOrganization: false`)
- Sessions track `activeOrganizationId` for multi-org support
- Rate limiting: 10 requests/minute on auth endpoints

### Data Models

Prisma schema uses MongoDB with `@map` directives for collection naming. Current models: User, Session, Account, Verification, Organization (with `OrganizationType` enum), Member, Invitation. All IDs use `@id @map("_id")` pattern for MongoDB.

### Environment Variables

Required (see `env.example`):

- `DATABASE_URL` — MongoDB connection string (must include `replicaSet=rs0&directConnection=true`)
- `BETTER_AUTH_SECRET` — Min 32 characters (generate with `openssl rand -base64 32`)
- `BETTER_AUTH_URL` — App URL (e.g., `http://localhost:3000`)

Note: When running Prisma CLI locally, `DATABASE_URL` must use `localhost`. Docker containers use `mongo` as the hostname.

## Code Style

- Biome handles linting and formatting: 2-space indentation, organized imports
- React Server Components are the default; use `"use client"` directive only when needed
- Use `cn()` from `@/lib/utils` for conditional Tailwind class merging
- Shadcn UI components follow the radix-vega style with RSC support enabled
- Prefer function components over arrow components for pages and layouts

## Guidelines

## 1. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before implementing:

- State your assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them - don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

## 2. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

## 3. Surgical Changes

**Touch only what you must. Clean up only your own mess.**

When editing existing code:

- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it - don't delete it.

When your changes create orphans:

- Remove imports/variables/functions that YOUR changes made unused.
- Don't remove pre-existing dead code unless asked.

The test: Every changed line should trace directly to the user's request.

## 4. Goal-Driven Execution

**Define success criteria. Loop until verified.**

Transform tasks into verifiable goals:

- "Add validation" → "Write tests for invalid inputs, then make them pass"
- "Fix the bug" → "Write a test that reproduces it, then make it pass"
- "Refactor X" → "Ensure tests pass before and after"

For multi-step tasks, state a brief plan:

```
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
```

Strong success criteria let you loop independently. Weak criteria ("make it work") require constant clarification.
