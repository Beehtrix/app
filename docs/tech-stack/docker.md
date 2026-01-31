# Docker Setup

Containerized development environment with Next.js, MongoDB, and supporting services.

## Overview

The project uses Docker Compose to orchestrate the development environment, ensuring consistency across different machines.

## Services

### App (Next.js)

**File:** [`Dockerfile`](../../Dockerfile)

Multi-stage build:

1. **deps** - Install dependencies
2. **builder** - Build application + generate Prisma client
3. **runner** - Production runtime

**Development overrides in docker-compose.yml:**

- Bind mounts for hot reloading
- `pnpm run dev` command
- Development environment variables

### MongoDB

**Image:** `mongo:7`

Configuration:

- Port: `27017`
- Replica set: `rs0`
- Persistent volume: `mongo-data`
- External access enabled

### MongoDB Init

One-time initialization service that initializes the replica set.

## Networks

**`eggflame-network`** - Bridge network for service communication

## Volumes

**`mongo-data`** - Persistent MongoDB data storage

## Usage

```bash
# Start all services
docker compose up -d

# View logs
docker compose logs -f

# Stop services
docker compose down

# Stop and remove volumes
docker compose down -v
```
