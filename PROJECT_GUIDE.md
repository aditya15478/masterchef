# ChefOnDemand: Project Guide for Developers

A plain-language overview of how this project is built, so a developer can review it and suggest changes.

## 1. What the product does
A marketplace where **customers (USER)** book independent **chefs (CHEF)** to cook at their home for a fixed, platform-set price. An **ADMIN** manages the platform.

Typical flow:
1. Customer posts a **Request** (what they want) or books a chef **directly**.
2. The chef **accepts or rejects** (no price negotiation).
3. A **Booking** is created, the customer **pays**, and the platform keeps a commission (`PLATFORM_FEE_PERCENT`, default 15%).
4. Chat, notifications, reviews and a **wallet** (credits/refunds) support the flow.
5. Cancellations follow a **cancellation policy** (see `backend/src/utils/cancellationPolicy.util.ts`).

## 2. Tech stack
| Part | Technology |
|---|---|
| Frontend | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, React Query (server data), Zustand (client state) |
| Backend | Node.js, Express, TypeScript, Zod (validation) |
| Database | PostgreSQL via Prisma ORM |
| Cache | Redis (optional in dev; used for password-reset tokens and caching) |
| Real-time | Socket.io (chat, live notifications) |
| Payments | Razorpay and Stripe (with webhook signature checks) |
| Email | Nodemailer (SMTP) |
| Tests | Jest (backend) |

## 3. Backend (`backend/`), runs on port 5000
Layered design: **route → controller → service → repository → database**.

```
backend/src/
  index.ts / app.ts     Server start-up and Express setup (CORS, security headers, logging)
  routes/               URL definitions, grouped: shared/, user/, chef/, admin/
  controllers/          Read the request, call a service, send the response
  services/             Business rules (booking, payment, wallet, auth, chat ...)
  repositories/         All database queries (Prisma)
  middleware/           Auth (JWT), role checks (RBAC), rate limiting, validation, uploads, redaction of admin-only fields
  validators/           Zod schemas for incoming data
  events/               Internal events (booking events, payment events)
  cron/                 Scheduled background jobs
  websocket/            Socket.io server
  config/               Environment, database, Redis, JWT, logger
  utils/                Email, money maths, cancellation policy
  __tests__/            Jest tests (auth, chat, commission, payments, cancellation ...)
backend/prisma/
  schema.prisma         Database structure
  migrations/           Database change history (3 migrations)
  seed.ts               Creates demo accounts
```

### API groups (all under `/api/v1/...`)
`auth`, `requests`, `bookings`, `payments`, `wallet`, `reviews`, `chat`, `notifications`, `users`, `chefs`, `admin`. Health check: `GET /api/health`.

### Database tables (Prisma models)
`User`, `ChefProfile`, `UserAddress`, `Request`, `Booking`, `Payment`, `Review`, `ChatMessage`, `Notification`, `RefreshToken`, `WalletTransaction`, `BankAccount`.

### Security design
- JWT access token (short-lived, sent as `Authorization: Bearer`) and refresh token (HTTP-only cookie, stored and rotated in the database).
- Passwords hashed. Role checks on the server (USER / CHEF / ADMIN).
- CORS allow-list (`ALLOWED_ORIGINS`), rate limiting, security headers.

## 4. Frontend (`frontend/`), runs on port 3000
```
frontend/
  app/                  Pages (Next.js App Router)
    (auth)/             login, register, forgot/reset password
    (user)/             customer pages: browse chefs, book chef, requests
    (chef)/             chef pages: offers, requests
    (admin)/            admin pages: bookings, management
    bookings/ chat/ payments/ profile/ settings/ dashboard/   shared pages
    privacy/ terms/     legal pages
  components/           Reusable UI: ui/ (buttons, cards, inputs), layout/ (navbar, sidebar), bookings/, chat/, chefs/, payments/, wallet/, dashboard/ ...
  services/             One file per backend area: all API calls live here
  lib/axios.ts          API client: adds the token, refreshes it when expired
  store/                Zustand store (logged-in user)
  hooks/ types/         Custom hooks and TypeScript types
```
The frontend talks to the backend at `NEXT_PUBLIC_API_URL` (default `http://localhost:5000`).

## 5. How to run locally
1. Start PostgreSQL. This setup uses a private local database on **port 5433**, with its data in `backend/.pgdata` (not on GitHub). Alternatively use a hosted Postgres such as Neon or Supabase and set `DATABASE_URL`.
2. `cd backend`, then `npm install`, create `.env` from `.env.example`, run `npx prisma migrate deploy`, `npx prisma generate`, `npm run prisma:seed`, then `npm run dev`.
3. `cd frontend`, then `npm install`, create `.env.local` from `.env.local.example`, then `npm run dev`.
4. Open `http://localhost:3000`.

Demo logins (from the seed): user `ananya.mehta@example.com` / `User@123`, chef `marco.rossi@chefondemand.com` / `Chef@123`, admin `admin@chefondemand.com` / `Admin@123`. Use these for local testing only.

## 6. Known gaps / questions for the reviewing developer
- **Redis is not installed locally**, so password reset and caching are disabled in development.
- **Frontend port clash:** the backend only allows `localhost:3000` and `localhost:3001` (CORS). Other addresses fail with "Network Error".
- **Payments** use Razorpay and Stripe test keys and need real keys before launch.
- **Email (SMTP)** must be configured for welcome and reset emails.
- **Database hosting:** moving to a managed cloud Postgres would remove the local-database steps.
- **Tests:** a Jest suite exists in the backend; none were found for the frontend.
- **Folder `frontend_backup_original_ui/`** (local only, not on GitHub) is a backup of the old UI.
- `.env` files and secrets are intentionally not in the repository.

## 7. Where to look when changing things
| I want to change... | Look in |
|---|---|
| A page's look or text | `frontend/app/...` and `frontend/components/...` |
| What a button calls on the server | `frontend/services/*.ts` |
| A business rule (price, cancellation, wallet) | `backend/src/services/*.ts`, `backend/src/utils/` |
| A new API URL | `backend/src/routes/` then `controllers/` |
| Database fields | `backend/prisma/schema.prisma` (then create a migration) |
| Who can access what | `backend/src/middleware/rbac.middleware.ts` |
