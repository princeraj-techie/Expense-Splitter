# SplitFlow — Expense Splitter (Mini Splitwise)

A modular, full-stack **Expense Splitter** web application built with **Express + TypeScript + PostgreSQL (Prisma) + Redis** on the backend and **React + TypeScript + Material UI + TanStack Query** on the frontend.

## Key Features

- **JWT Authentication & Session Management**: Register, sign in, refresh tokens, and sign out with bcrypt password hashing and strict per-account data isolation.
- **Member Management**: Add, view, edit, and delete group members with avatar color customization. Prevents deletion of any member linked to an expense (enforced at both service and PostgreSQL foreign-key `RESTRICT` levels).
- **Expense Management**: Atomic transaction-backed CRUD for shared expenses (`title`, `amount`, `category`, `expenseDate`, `paidBy`, and selected `participantIds`), plus search, category/payer filters, sorting, and pagination.
- **Dynamic Equal Splitting (Logic 1)**: Splits each expense equally among only the selected participants in integer minor units (paise/cents), distributing remainder cents deterministically so the sum of participant shares always equals the exact expense amount.
- **Simplified Settlements (Logic 2)**: Computes each member's total paid, actual share, and net balance, then runs a greedy two-pointer settlement algorithm to eliminate intermediate hops (e.g., Rahul owes Amit ₹500 and Amit owes Rohit ₹500 simplifies directly to Rahul pays Rohit ₹500).
- **Redis Server-Side Caching**: Per-user versioned cache keys (`es:u:<userId>:v<N>:<scope>`) for O(1) cache invalidation on writes, with automatic fallback to PostgreSQL if the Redis container is offline.
- **Interactive Material UI Dashboard**: KPI cards, member paid-vs-share balance bars, simplified transfer suggestions with one-click copy, category-wise donut chart, and dark/light mode toggle.

## Tech Stack

| Layer | Technologies |
|-------|--------------|
| **Frontend** | React 18, TypeScript, Vite, Material UI v6, TanStack Query v5, Axios, React Router v6, React Hook Form + Zod, Recharts |
| **Backend** | Node.js, Express, TypeScript, Prisma ORM, PostgreSQL 16, Redis (`ioredis`), Passport JWT, bcryptjs, Joi, Winston |
| **Testing & API Docs** | Node.js Test Runner (`node:test`), Supertest, Postman Collection (`postman/Expense_Splitter.postman_collection.json`) |

## Project Structure

```text
├── prisma/
│   ├── migrations/                # PostgreSQL migrations
│   └── schema/                    # Multi-file Prisma schema (one file per model + colocated enums)
├── postman/
│   └── Expense_Splitter.postman_collection.json
├── src/
│   ├── main.ts                    # Process bootstrap (PostgreSQL + Redis + HTTP server)
│   ├── app.ts                     # Express app & security middleware
│   ├── config/                    # Env validation, Prisma, Redis, Passport JWT, logger
│   ├── common/                    # Auth/error/validation middlewares, Redis cache service, utils
│   ├── modules/
│   │   ├── auth/                  # Register, login, logout, refresh, me
│   │   ├── user/                  # User persistence
│   │   ├── token/                 # JWT generation & refresh token tracking
│   │   ├── member/                # Member CRUD & linked-expense delete protection
│   │   ├── expense/               # Atomic expense CRUD, filtering & pagination
│   │   ├── settlement/            # Equal split engine, balances, simplified settlements & dashboard
│   │   └── health/                # PostgreSQL & Redis readiness check
│   └── routes/v1/                 # API v1 router
├── tests/                         # Integration tests
└── frontend/
    └── src/
        ├── lib/                   # Axios, TanStack Query client, MUI theme, auth hooks, formatters
        ├── providers/             # App providers (Theme, QueryClient, Router, ErrorBoundary)
        ├── components/            # Responsive MUI AppShell, route guards
        ├── routes/                # Public & protected route configuration
        └── features/
            ├── auth/              # Login & registration UI
            ├── dashboard/         # KPIs, balances, simplified settlements, category chart
            ├── members/           # Member cards & add/edit modal
            └── expenses/          # Paginated/filtered expense table & live split preview modal
```

## Local Setup

### Prerequisites
- Node.js `>= 18`
- PostgreSQL `16+`
- Docker (optional, for Redis server-side caching)

### 1. Start Redis (Optional Docker Container)
```bash
docker run -d --name expense-splitter-redis -p 6379:6379 redis:7-alpine
```
> If Redis is not started, the backend automatically bypasses Redis and serves live PostgreSQL queries without failing.

### 2. Configure & Run Backend
```bash
cp .env.example .env
# Update DATABASE_URL and JWT_SECRET in .env

pnpm install
pnpm prisma generate
pnpm prisma db push
pnpm dev
```
API runs at `http://localhost:8080/v1`.

### 3. Configure & Run Frontend
```bash
cd frontend
cp .env.example .env
# VITE_API_URL=http://localhost:8080/v1

pnpm install
pnpm dev
```
Frontend runs at `http://localhost:5173`.

## Running Tests & Checks

```bash
# Backend unit & API integration tests
pnpm test

# TypeScript checks & builds
pnpm typecheck
pnpm build

cd frontend
pnpm build
```

## REST API Overview (`/v1`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/health` | No | PostgreSQL & Redis connectivity status |
| `POST` | `/auth/register` | No | Register a new account |
| `POST` | `/auth/login` | No | Sign in and obtain JWT tokens |
| `POST` | `/auth/refresh-tokens` | No | Rotate refresh token |
| `GET` | `/auth/me` | JWT | Get authenticated user profile |
| `POST` | `/auth/logout` | JWT | Invalidate current session |
| `GET` | `/members` | JWT | List group members |
| `POST` | `/members` | JWT | Add a group member |
| `PATCH` | `/members/:memberId` | JWT | Update a group member |
| `DELETE` | `/members/:memberId` | JWT | Delete a member (blocked if linked to any expense) |
| `GET` | `/expenses` | JWT | Paginated & filtered expenses list |
| `POST` | `/expenses` | JWT | Create expense with atomic equal split |
| `PUT` | `/expenses/:expenseId` | JWT | Update expense & recalculate splits |
| `DELETE` | `/expenses/:expenseId` | JWT | Delete expense & recalculate balances |
| `GET` | `/balances` | JWT | Per-member paid, share, and net balances |
| `GET` | `/settlements` | JWT | Simplified payment suggestions |
| `GET` | `/dashboard` | JWT | Full dashboard summary, balances, settlements, and category breakdown |
