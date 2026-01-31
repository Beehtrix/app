# Project Configuration

Development tooling and project setup configuration.

## Overview

The project is configured with modern development tools for code quality, formatting, and build optimization.

## Tools

### Biome (Linting & Formatting)

**File:** [`biome.json`](../../biome.json)

Replaces ESLint and Prettier with a single fast tool.

```bash
# Check code
pnpm lint

# Format code
pnpm format
```

### TypeScript

**File:** [`tsconfig.json`](../../tsconfig.json)

Strict TypeScript configuration with path aliases:

- `@/*` → `./src/*`

### Package Manager

**pnpm** with workspace support

**File:** [`pnpm-workspace.yaml`](../../pnpm-workspace.yaml)

### Next.js

**File:** [`next.config.ts`](../../next.config.ts)

Configuration for standalone output (Docker deployment).

## Scripts

**File:** [`package.json`](../../package.json)

```json
{
  "dev": "next dev",
  "build": "next build",
  "lint": "biome check",
  "format": "biome format --write",
  "db:generate": "prisma generate",
  "db:push": "prisma db push",
  "db:studio": "prisma studio"
}
```

## Environment Variables

**File:** [`env.example`](../../env.example)

| Variable             | Description               |
| -------------------- | ------------------------- |
| `NODE_ENV`           | development/production    |
| `DATABASE_URL`       | MongoDB connection string |
| `BETTER_AUTH_SECRET` | Auth encryption key       |
| `BETTER_AUTH_URL`    | App base URL              |

## Project Structure

```
.
├── src/
│   ├── app/           # Next.js app router
│   ├── components/    # React components
│   │   └── ui/        # Shadcn UI components
│   └── lib/           # Utility functions
├── prisma/            # Database schema
├── generated/         # Generated Prisma client
├── docs/              # Documentation
│   ├── features/      # Feature documentation
│   └── tech/          # Tech stack documentation
├── public/            # Static assets
└── ...config files
```
