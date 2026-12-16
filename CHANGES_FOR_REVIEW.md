# Changes Made for Cloud Deployment (for review)

**Goal:** make the project ready to go live: frontend on **Vercel**, backend on **Railway**, database on a **hosted PostgreSQL** (Neon/Supabase), with all addresses and secrets coming from environment variables.

**Status:** changes are made in the working folder; they are not committed or pushed until approved. The TypeScript build (`tsc --noEmit`) passes. The Jest tests need a live database and could not be run in the session where the changes were made, so please run `npm test` in `backend/`.

---

## 1. Summary table

| # | Area | File | What changed | Why |
|---|---|---|---|---|
| 1 | Backend | `backend/src/config/cors.ts` (**new**) | `isOriginAllowed()` helper: exact origins plus wildcards like `https://*.vercel.app` | One place for the allow-list, used by both the API and Socket.io |
| 2 | Backend | `backend/src/app.ts` | CORS check now calls `isOriginAllowed()` | Wildcard support for Vercel preview URLs |
| 3 | Backend | `backend/src/websocket/index.ts` | Socket.io CORS uses the same helper (was a plain array) | Socket origins come from env and match the API rules |
| 4 | Backend | `backend/src/config/env.ts` | New: `REDIS_ENABLED`, `COOKIE_SAMESITE` (empty = auto). **Now required (no defaults):** `PORT`, `ALLOWED_ORIGINS`, `APP_URL`, `SUPPORT_EMAIL`, `PLATFORM_FEE_PERCENT`. `REDIS_URL` only required if `REDIS_ENABLED=true` | No hidden hard-coded defaults; the server refuses to start with a clear message if one is missing |
| 4a | Backend | `backend/src/utils/email.util.ts`, `backend/src/services/chef.service.ts` | Removed the hard-coded `https://chefondemand.com` and `support@chefondemand.com` fallbacks; they now use `APP_URL` and `SUPPORT_EMAIL` from env | Emails would otherwise link to the wrong site |
| 5 | Backend | `backend/src/utils/jwt.util.ts` | Cookie `sameSite` was hard-coded `strict`; now from `COOKIE_SAMESITE`, default `none` in production (and `secure` is forced on when `none`) | **Login would fail** across two domains (Vercel and Railway) with `strict` |
| 6 | Backend | `backend/src/index.ts`, `backend/src/config/redis.ts` | **Redis flag:** `REDIS_ENABLED=false` means no Redis connection at all. An in-memory store (with expiry and a size cap) replaces it, so password reset and caching still work on a single instance. `REDIS_ENABLED=true` connects and exits on failure. Startup logs no longer print `localhost` URLs | You do not want Redis now; this removes the error spam and the dependency |
| 7 | Backend | `backend/src/utils/email.util.ts` | Password-reset link `/auth/reset-password` → `/reset-password` | **Bug fix:** the frontend page lives at `/reset-password` |
| 8 | Backend | `backend/package.json` | `build` = `prisma generate && tsc && tsc-alias`; added `migrate:deploy` and `start:prod` (= `prisma migrate deploy && node dist/index.js`) | Database migrations apply automatically on each deploy |
| 9 | Backend | `backend/.env`, `backend/.env.example` | Rewritten and grouped. Local values on active lines, production values in `# PROD:` comments. Existing secrets in `.env` were preserved (backup kept outside the repo) | Direct reference for the Railway dashboard |
| 10 | Frontend | `frontend/hooks/useSocket.ts`, `frontend/lib/axios.ts` | Removed the `http://localhost:5000` fallbacks. Socket URL = `NEXT_PUBLIC_SOCKET_URL` (falls back to `NEXT_PUBLIC_API_URL`). A missing API URL logs a clear console error | No hard-coded address |
| 11 | Frontend | `frontend/next.config.js` | The `/api` rewrite is skipped when `NEXT_PUBLIC_API_URL` is not set. Image hostnames (previously `localhost` and a fixed S3 bucket) now come from `NEXT_PUBLIC_IMAGE_DOMAINS` | Previously produced `undefined/api/...`; no hard-coded hosts |
| 12 | Frontend | `frontend/.env.local`, `frontend/.env.local.example` | Local values on active lines, production values in `# PROD:` comments | Direct reference for the Vercel dashboard |
| 13 | Deploy | `backend/railway.json` (**new**) | Railway build (`npm install --include=dev && npm run build`), start (`npm run start:prod`), health check `/api/health` | Backend deploy on Railway |
| 14 | Docs | `DEPLOYMENT.md` (**new**) | Step-by-step go-live guide and env var tables | Vercel + Railway steps, what to update when a URL changes |
| 15 | Docs | `README.md` | Setup now says `prisma migrate deploy` (was `db push`); link to `DEPLOYMENT.md` | The old line was outdated |
| 16 | Docs | `PROJECT_GUIDE.md` (**new**) | Overview of frontend and backend for a developer | To share with a reviewing developer |

---

## 2. Details worth a developer's attention

### Prisma and the cloud database
- `schema.prisma` is **unchanged**: provider `postgresql`, `url = env("DATABASE_URL")`. It is already cloud-compatible.
- Only `DATABASE_URL` is needed (host, user and password are inside it). Use `?sslmode=require`; on Neon use the **direct, non-pooled** string with `&connection_limit=5`.
- A `directUrl` was deliberately **not** added: it would force a second variable, and you asked for one.

### CORS and Socket.io (`backend/src/config/cors.ts`)
```
ALLOWED_ORIGINS=https://myapp.vercel.app,https://*.vercel.app
```
- `*` matches one sub-domain label only (`[^.]+`), so `https://a.vercel.app.evil.com` does **not** match.
- Requests with no `Origin` header (curl, server-to-server) are still allowed, as before.
- Not unit-tested yet. A small test would be a good addition.

### Cookies (`backend/src/utils/jwt.util.ts`)
- New helper `cookieSameSite()`: uses `COOKIE_SAMESITE` if set, otherwise `none` in production and `strict` in development.
- `secure` is `true` in production or whenever `sameSite` is `none` (browsers require this).
- Applies to `setTokenCookies` and `clearTokenCookies`.
- **Risk:** browsers that block third-party cookies can still break login on Vercel + Railway domains. The robust fix is a custom domain with `app.` and `api.` subdomains.

### Redis (`backend/src/config/redis.ts`, `backend/src/index.ts`)
- `REDIS_ENABLED=false` (current): `redis` is `null`, no connection attempt, and `redisGet/Set/Del/Exists` use an in-process `Map` with TTL expiry (max 10,000 entries).
- **Limits of the memory store:** single instance only; a restart clears it (pending password-reset links stop working). Cached user/chef data can be stale if several instances run.
- `REDIS_ENABLED=true`: connects with `REDIS_URL`; the server exits if the ping fails.

### Environment variables
Backend (`backend/.env` and `.env.example`): all values, with `# PROD:` examples. New or changed: `REDIS_ENABLED`, `COOKIE_SAMESITE`, `APP_URL`, `SUPPORT_EMAIL` (new); `PORT`, `ALLOWED_ORIGINS`, `PLATFORM_FEE_PERCENT` (now required).
Frontend (`frontend/.env.local` and `.env.local.example`): `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SOCKET_URL`, `NEXT_PUBLIC_RAZORPAY_KEY_ID`, `NEXT_PUBLIC_IMAGE_DOMAINS` (new).

---

## 3. What was NOT changed
- Database schema and migrations: untouched.
- Business logic (bookings, payments, wallet): untouched.
- Local development still works with the existing `.env` files.
- `.env` files and the local database folder (`backend/.pgdata`) stay out of Git.
- `frontend_backup_original_ui/` stays out of Git.

## 4. Known issues and open items for the reviewer
1. **Backend tests** (`npm test`) require a live database; they could not be run in the session that made these changes. Please run them.
2. **Wildcard CORS matcher** has no unit test.
3. Socket.io needs the backend on a long-running host (Railway), not Vercel.
4. **Payment webhooks** (Stripe/Razorpay) must be re-pointed to the live backend URL.
5. **Seed data** (`npm run prisma:seed`) creates demo accounts with known passwords. Change or delete them before real users arrive.
6. `NEXT_PUBLIC_*` variables are baked in at build time: after changing one on Vercel, redeploy.
7. The `build` script needs the `prisma` CLI (a devDependency), so `railway.json` uses `npm install --include=dev`.
8. Remaining intentionally fixed strings (not deployment-specific): app name "ChefOnDemand" in emails and the JWT issuer/audience names in `backend/src/config/jwt.ts`.
9. `backend/.env` was regenerated. A backup of the old file is in the session scratch folder, outside the repo.

## 5. How to check it works (for the reviewer)
1. `cd backend`, run `npx tsc --noEmit` (should print nothing) and `npm test` (needs the database).
2. `cd frontend`, run `npx tsc --noEmit` (should print nothing).
3. Start both apps locally with the env files; log in as `ananya.mehta@example.com` / `User@123` (after `npm run prisma:seed`).
4. Delete one required variable (e.g. `APP_URL`) from `backend/.env`: the server must refuse to start and name the missing variable.
5. Set `REDIS_ENABLED=false`: no `[Redis]` log lines; "forgot password" still issues a working reset link.
6. Try a request from an origin not listed in `ALLOWED_ORIGINS`: it must be rejected.

## 6. How to review quickly
```
git diff                       # all modified files
git status                     # new files: cors.ts, railway.json, DEPLOYMENT.md, PROJECT_GUIDE.md, this file
```
Start with: `backend/src/utils/jwt.util.ts`, `backend/src/config/cors.ts`, `backend/src/index.ts`, `backend/package.json`.
