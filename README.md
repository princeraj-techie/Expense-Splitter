# SplitFlow — Expense Splitter (Mini Splitwise)

A full-stack, production-ready **Expense Splitter** web application built with a modular **Express + TypeScript + PostgreSQL (Prisma) + Redis** backend and a feature-sliced **React + TypeScript + Material UI + Tailwind CSS + TanStack Query** frontend.

---

## Table of Contents

- [Key Features](#key-features)
- [Core Algorithms](#core-algorithms)
- [Tech Stack](#tech-stack)
- [Modular Project Structure](#modular-project-structure)
- [Running with Docker](#running-with-docker)
  - [Option A: Full Stack with Docker (App + PostgreSQL + Redis)](#option-a-full-stack-with-docker-app--postgresql--redis)
  - [Option B: Docker App Containers with Your Own PostgreSQL & Redis](#option-b-docker-app-containers-with-your-own-postgresql--redis)
  - [Option C: Standalone Docker Images](#option-c-standalone-docker-images)
- [Running Manually (Local Development)](#running-manually-local-development)
- [Tests, Typechecking & Linting](#tests-typechecking--linting)
- [REST API Reference (`/v1`)](#rest-api-reference-v1)
- [Database Schema](#database-schema)

---

## Key Features

- **JWT Authentication & Session Isolation**: Register, sign in, refresh tokens, and sign out (`bcrypt` password hashing, JWT access/refresh tokens with expiry, active session tracking, and strict per-user data ownership checks across all routes).
- **Group Member Management**: Add, view, search, edit, and delete members with avatar accent colors. Prevents deletion of any member linked to an expense (enforced at the UI, service layer, and PostgreSQL `ON DELETE RESTRICT` foreign keys).
- **Atomic Expense Management**: Create, view, edit, and delete expenses (`title`, `amount`, `category`, `expenseDate`, `paidById`, `participantIds`, `notes`) wrapped in `prisma.$transaction`, with search, category/payer/date filtering, sorting, and server-side pagination.
- **Dashboard & Analytics**: Total expenses, member count, transaction count, per-member paid vs. share balance indicators, simplified payment suggestions with one-click copy, and a category-wise spending donut chart.
- **Resilient Redis Caching**: Per-user versioned cache keys (`es:u:<userId>:v<N>:<scope>`) providing `O(1)` invalidation on writes via `INCR` and automatic bypass/fallback to PostgreSQL whenever Redis is offline.
- **Production Hardening**: Helmet security headers, XSS sanitization, compression, configurable CORS, auth rate limiting in production, Joi request validation, structured Winston logging, graceful shutdown, and `/health` readiness probes.

---

## Core Algorithms

1. **Dynamic Equal Splitting (Logic 1 — `src/modules/settlement/settlement.calculator.ts`)**:
   - Splits each expense equally among **only the selected unique participants**.
   - Converts decimal amounts (`NUMERIC(12,2)`) to integer minor units (paise/cents) to avoid IEEE-754 floating-point drift.
   - Distributes indivisible remainder cents deterministically (sorted by `memberId`) so `sum(shareAmount) === expense.amount` always holds with zero rounding loss.
   - Recalculates balances automatically on every expense creation, update, or deletion.

2. **Simplified Settlement (Logic 2 — `simplifySettlements`)**:
   - Computes each member's `netCents = totalPaidCents - totalShareCents`.
   - Matches net debtors directly against net creditors using a greedy two-pointer algorithm.
   - Eliminates zero-net intermediaries automatically (e.g., if Rahul owes Amit ₹500 and Amit owes Rohit ₹500, Amit's net balance is ₹0, so the engine outputs a single direct transfer: **Rahul → Rohit ₹500**).

---

## Tech Stack

| Layer | Technologies |
|-------|--------------|
| **Frontend** | React 18, TypeScript, Vite, Material UI v6, Tailwind CSS, Axios, React Router v6, TanStack Query v5, React Hook Form + Zod, Recharts |
| **Backend** | Node.js 20, Express, TypeScript, Prisma ORM, PostgreSQL 19, Redis (`ioredis`), Passport JWT, `bcryptjs`, Joi, Winston |
| **Containerization** | Multi-stage Dockerfiles (`node:20-alpine`, `nginx:1.27-alpine`), Docker Compose (full-stack & external-DB modes) |
| **Testing & API Docs** | Node.js Test Runner (`node:test`), Supertest, ESLint, Postman Collection (`postman/Expense_Splitter.postman_collection.json`) | Swagger docs

---

## Modular Project Structure

```text
├── Dockerfile                             # Multi-stage production backend image
├── docker-entrypoint.sh                   # Optional auto-migration + server startup
├── docker-compose.yml                     # Full stack: postgres + redis + api + web
├── docker-compose.external-db.yml         # App-only stack (connects to external/host Postgres & Redis)
├── .env.example                           # Backend environment template
├── prisma/
│   ├── migrations/                        # Versioned PostgreSQL SQL migrations
│   └── schema/                            # Modular multi-file Prisma schema (one model per file)
├── postman/
│   └── Expense_Splitter.postman_collection.json
├── src/
│   ├── main.ts                            # Process bootstrap, DB/Redis connect, graceful shutdown
│   ├── app.ts                             # Express setup, security middlewares, CORS, error handling
│   ├── config/                            # Joi-validated env config, Prisma, Redis, Passport, logger
│   ├── common/                            # Auth/validate/error/rate-limit middlewares, Redis cache, utils
│   ├── modules/
│   │   ├── auth/                          # Register, login, logout, refresh-tokens, /me
│   │   ├── user/                          # User persistence & lookup
│   │   ├── token/                         # JWT signing & refresh token verification
│   │   ├── member/                        # Member CRUD & linked-expense deletion guard
│   │   ├── expense/                       # Atomic expense CRUD, filters & pagination
│   │   ├── settlement/                    # Split calculator, balances, simplified settlements, dashboard
│   │   └── health/                        # PostgreSQL & Redis health check endpoint
│   └── routes/v1/                         # Versioned API router (/v1)
├── tests/
│   └── api.integration.test.ts            # End-to-end REST API integration test suite
└── frontend/
    ├── Dockerfile                         # Multi-stage React build + Nginx runtime
    ├── nginx/default.conf.template        # SPA routing + /v1 reverse proxy
    ├── .env.example                       # Frontend environment template
    └── src/
        ├── lib/                           # Axios client, TanStack Query keys, theme, auth hooks, formatters
        ├── providers/                     # Theme, QueryClient, Router, ErrorBoundary
        ├── components/                    # Responsive AppShell, route guards, notifications
        ├── routes/                        # Public & protected route trees
        └── features/
            ├── auth/                      # Login & registration screens
            ├── dashboard/                 # KPIs, paid-vs-share balances, settlements, category pie chart
            ├── members/                   # Member directory & add/edit/delete modals
            └── expenses/                  # Paginated/filtered expense table & live split preview modal
```

---

## Running with Docker

### Option A: Full Stack with Docker (App + PostgreSQL + Redis)

Use this when you want Docker to start **PostgreSQL, Redis, the Backend API, and the Nginx Frontend** together:

```bash
# Build and start all 4 services (postgres, redis, api, web)
docker compose up -d --build
```

- **Frontend UI**: [http://localhost:3000](http://localhost:3000)
- **Backend API**: [http://localhost:8080/v1](http://localhost:8080/v1)
- **Health Check**: [http://localhost:8080/v1/health](http://localhost:8080/v1/health)

Prisma migrations are applied automatically on startup (`RUN_MIGRATIONS=true`).

To stop everything (add `-v` only if you want to wipe database volumes):
```bash
docker compose down
```

### Option B: Docker App Containers with Your Own PostgreSQL & Redis

Use this when you run **PostgreSQL and Redis yourself** (locally on your machine or externally) and only want the **API + Web** running in Docker:

1. Ensure PostgreSQL is running and accessible, then start only `api` and `web`:
   ```bash
   # Uses host.docker.internal:5432 and host.docker.internal:6379 by default,
   # or pass your own DATABASE_URL / REDIS_URL:
   DATABASE_URL="postgresql://postgres:postgres@host.docker.internal:5432/expense_splitter?schema=public" \
   REDIS_URL="redis://host.docker.internal:6379" \
   JWT_SECRET="your-strong-secret-here" \
   docker compose -f docker-compose.external-db.yml up -d --build
   ```
   *(If Redis is not started yet, the API boots cleanly and bypasses caching until Redis comes online.)*

2. Access the app at [http://localhost:3000](http://localhost:3000) and API at [http://localhost:8080/v1](http://localhost:8080/v1).

### Option C: Standalone Docker Images

Build and run the backend and frontend images individually:

```bash
# 1. Build images
docker build -t expense-splitter-api:latest .
docker build -t expense-splitter-web:latest ./frontend

# 2. Run backend container
docker run -d --name expense-splitter-api \
  -p 8080:8080 \
  --add-host=host.docker.internal:host-gateway \
  -e DATABASE_URL="postgresql://postgres:postgres@host.docker.internal:5432/expense_splitter?schema=public" \
  -e REDIS_URL="redis://host.docker.internal:6379" \
  -e JWT_SECRET="change-this-to-a-long-random-secret" \
  -e RUN_MIGRATIONS="true" \
  expense-splitter-api:latest

# 3. Run frontend container (proxies /v1 requests to BACKEND_URL)
docker run -d --name expense-splitter-web \
  -p 3000:80 \
  --add-host=host.docker.internal:host-gateway \
  -e BACKEND_URL="http://host.docker.internal:8080" \
  expense-splitter-web:latest
```

---

## Running Manually (Local Development)

### Prerequisites

- **Node.js** `>= 18` (recommended `20+`) and **pnpm** (`corepack enable`)
- **PostgreSQL** `16+`
- **Redis** `7+` *(optional — if Redis is offline, the API automatically falls back to live PostgreSQL queries)*

### 1. Start PostgreSQL & Redis (Optional Redis via Docker)

Ensure PostgreSQL has a database matching `DATABASE_URL` (e.g. `expense_splitter`). Optionally start Redis:
```bash
docker run -d --name expense-splitter-redis -p 6379:6379 redis:7-alpine
```

### 2. Configure & Run the Backend

```bash
cp .env.example .env
# Edit .env with your DATABASE_URL, JWT_SECRET, and optional REDIS_URL

pnpm install
pnpm prisma generate
pnpm prisma migrate deploy   # or: pnpm prisma db push
pnpm dev
```

For production manual execution:
```bash
pnpm build
pnpm start:prod
```

The API runs at `http://localhost:8080/v1`.

### 3. Configure & Run the Frontend

```bash
cd frontend
cp .env.example .env
# VITE_API_URL=http://localhost:8080/v1 (or leave unset to use Vite's /v1 proxy)

pnpm install
pnpm dev
```

The frontend runs at `http://localhost:5173`.

---

## Tests, Typechecking & Linting

```bash
# Unit tests (no DB required)
node --import tsx --test src/modules/settlement/__tests__/settlement.calculator.test.ts

# Full unit + API integration test suite (requires PostgreSQL running & migrated)
pnpm test

# Backend TypeScript check & production build
pnpm typecheck
pnpm build

# Frontend ESLint & production build
pnpm --dir frontend lint
pnpm --dir frontend build
```

---

## REST API Reference (`/v1`)

Import [`postman/Expense_Splitter.postman_collection.json`](postman/Expense_Splitter.postman_collection.json) into Postman for ready-to-run requests with automatic JWT variable capture.

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/v1/health` (or `/health`) | Public | PostgreSQL & Redis connectivity status |
| `POST` | `/v1/auth/register` | Public | Register user account & issue JWT tokens |
| `POST` | `/v1/auth/login` | Public | Authenticate user & issue JWT tokens |
| `POST` | `/v1/auth/refresh-tokens` | Public | Rotate refresh & access tokens |
| `GET` | `/v1/auth/me` | Bearer JWT | Get current user profile |
| `POST` | `/v1/auth/logout` | Bearer JWT | Invalidate current session |
| `POST` | `/v1/auth/logout-all` | Bearer JWT | Invalidate all user sessions |
| `GET` | `/v1/members` | Bearer JWT | List account members & expense linkage flags |
| `POST` | `/v1/members` | Bearer JWT | Add a group member |
| `PATCH` / `PUT` | `/v1/members/:memberId` | Bearer JWT | Update a member |
| `DELETE` | `/v1/members/:memberId` | Bearer JWT | Delete a member (`409` if linked to any expense) |
| `GET` | `/v1/expenses` | Bearer JWT | Paginated, searchable, filterable, sortable expenses |
| `GET` | `/v1/expenses/:expenseId` | Bearer JWT | Get single expense with per-participant shares |
| `POST` | `/v1/expenses` | Bearer JWT | Create expense + atomic equal split |
| `PUT` / `PATCH` | `/v1/expenses/:expenseId` | Bearer JWT | Update expense + atomically recalculate splits |
| `DELETE` | `/v1/expenses/:expenseId` | Bearer JWT | Delete expense + recalculate balances |
| `GET` | `/v1/balances` | Bearer JWT | Per-member total paid, actual share, and net balance |
| `GET` | `/v1/settlements` | Bearer JWT | Simplified direct payment suggestions |
| `GET` | `/v1/dashboard` | Bearer JWT | Aggregated KPIs, balances, settlements & category chart data |

---

## Database Schema

Defined across modular Prisma files in [`prisma/schema/`](prisma/schema/):

- **`users`**: `id` (UUID PK), `name`, `email` (unique), `password_hash`, `role`, `is_active`, timestamps
- **`members`**: `id` (UUID PK), `user_id` (FK → `users.id` `CASCADE`), `name`, `email`, `avatar_color`, unique `(user_id, name)`
- **`expenses`**: `id` (UUID PK), `user_id` (FK → `users.id` `CASCADE`), `title`, `amount` (`NUMERIC(12,2)`), `category`, `expense_date`, `paid_by` (FK → `members.id` `RESTRICT`), `notes`
- **`expense_members`**: `id` (UUID PK), `expense_id` (FK → `expenses.id` `CASCADE`), `member_id` (FK → `members.id` `RESTRICT`), `share_amount` (`NUMERIC(12,2)`), unique `(expense_id, member_id)`
- **`sessions`** & **`tokens`**: Active session tracking and refresh token revocation
