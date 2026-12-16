# ChefOnDemand

A chef-on-demand marketplace: customers book independent, verified chefs to cook in their homes for a fixed, platform-set price. No back-and-forth negotiation — customers post a request or book a chef directly, the chef accepts or declines, and payment/commission is handled by the platform.

## Architecture

```
backend/    Express + TypeScript API, PostgreSQL (Prisma ORM), Redis (cache), Socket.io (real-time)
frontend/   Next.js 14 (App Router) + TypeScript, Tailwind CSS, React Query, Zustand
```

- **Auth**: JWT access + refresh tokens. Access token in an `Authorization: Bearer` header (stored client-side); refresh token in an HTTP-only cookie scoped to `/api/v1/auth/refresh-token`.
- **Roles**: `USER` (customer), `CHEF`, `ADMIN` — enforced via role middleware on the backend.
- **Real-time**: Socket.io pushes booking/chat notifications to a per-user room (`user:<id>`).
- **Payments**: Razorpay and Stripe integrations, with webhook signature verification. Platform commission is configurable via `PLATFORM_FEE_PERCENT`.
- **Booking model**: a `Request` (what the customer wants) is either browsed openly by chefs (`POST /requests` → `GET /requests/open`) or aimed at one chef directly (`POST /bookings/direct`). Either way it resolves to a `Booking` the chef must accept or reject — no price negotiation.

## Prerequisites

- Node.js 18+
- PostgreSQL running locally (or reachable via `DATABASE_URL`)
- Redis running locally (optional in dev — the API degrades gracefully with caching/password-reset disabled if Redis is unreachable)

## Setup

```bash
# Backend
cd backend
npm install
cp .env.example .env        # fill in DATABASE_URL, JWT secrets, etc. — see below
npx prisma migrate deploy   # apply the migrations to your database
npm run prisma:seed         # optional: seed demo admin/chef/user accounts
npm run dev                 # http://localhost:5000

# Frontend (separate terminal)
cd frontend
npm install
cp .env.local.example .env.local   # set NEXT_PUBLIC_API_URL if not http://localhost:5000
npm run dev                 # http://localhost:3000
```

Health check: `GET http://localhost:5000/api/health`

## Environment variables (backend/.env)

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `REDIS_URL` | Redis connection string |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | Signing secrets — generate with `openssl rand -hex 48` or similar, min 32 chars |
| `JWT_ACCESS_EXPIRES_IN` / `JWT_REFRESH_EXPIRES_IN` | Token lifetimes (e.g. `15m`, `7d`) |
| `COOKIE_SECRET` | Cookie-signing secret, min 32 chars |
| `ALLOWED_ORIGINS` | Comma-separated CORS allow-list (frontend origin(s)) |
| `PLATFORM_FEE_PERCENT` | Platform commission as a percentage, e.g. `15` = 15% |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | Razorpay credentials (test keys fine for dev) |
| `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` | Stripe credentials |
| `SMTP_*` / `FROM_EMAIL` | Outbound email (password reset, chef approval notices) |

**Never commit `backend/.env`** — it's excluded via `.gitignore`. Only `.env.example` (placeholder values) should be tracked.

## API surface

Routes are versioned under `/api/v1/`: `auth`, `users`, `chefs`, `requests`, `bookings`, `payments`, `reviews`, `chat`, `notifications`, `admin`. Each route file under `backend/src/routes/` documents its own endpoints inline. There's no generated OpenAPI spec yet — read the route files directly for the authoritative contract.

## Testing

```bash
cd backend
npm test          # Jest + Supertest — covers the endpoints listed in backend/src/__tests__/
```

Test coverage is currently targeted at previously-fixed regressions (payment access control, auth flows, money rounding, admin query limits) rather than full breadth. Frontend has no automated test suite yet — verify UI changes manually against `npm run dev`.

## Known gaps

- No committed Prisma migration history (`prisma/migrations/`) — schema changes are applied via `prisma db push`. Move to `prisma migrate dev` before this goes to a shared/production database.
- No OpenAPI/Swagger documentation.
- No error-tracking integration (e.g. Sentry) — errors are logged via Winston (`backend/src/config/logger.ts`) only.
- The public marketing pages for `/pricing`, full chef FAQ, and a from-scratch legal review of `/privacy` and `/terms` are still placeholders.


## Deploying
See [DEPLOYMENT.md](DEPLOYMENT.md) for the Vercel + Railway + hosted-Postgres go-live guide.
