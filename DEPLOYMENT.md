# Going Live: Vercel (frontend) + Railway (backend)

Yes: the frontend on Vercel and the backend on Railway work together, as long as the environment variables below point at each other. Everything that changes between local and production lives in the two env files. Nothing is hard-coded.

Each env file shows the **local value** on the active line and the **production value** in a `# PROD:` comment directly above it:
- `backend/.env` (copy of `backend/.env.example`) → Railway variables
- `frontend/.env.local` (copy of `frontend/.env.local.example`) → Vercel variables

## How the pieces connect
```
Browser ──► Vercel (Next.js frontend) ── NEXT_PUBLIC_API_URL ──► Railway (Express API + Socket.io) ──► PostgreSQL
                                                                      ▲
Railway ALLOWED_ORIGINS + APP_URL must contain the Vercel URL ────────┘
```
Two URLs link them. Each side needs the other's address.

## Step-by-step

### Step 1: Database
Create a hosted PostgreSQL (Railway's own Postgres plugin, Neon or Supabase). Copy its connection string. Only `DATABASE_URL` is needed (it includes host, user and password). For Neon use the direct string and add `?sslmode=require&connection_limit=5`.

### Step 2: Deploy the backend on Railway
1. Railway → **New Project → Deploy from GitHub repo** → pick `masterchef`.
2. Service **Settings → Root Directory = `backend`** (Railway then uses `backend/railway.json`).
3. **Variables:** add every variable from `backend/.env.example` using the `# PROD:` values. Leave `PORT` unset (Railway sets it). Keep `REDIS_ENABLED=false`. Use these for now (you don't have the Vercel URL yet):
   - `ALLOWED_ORIGINS` = `http://localhost:3000` (temporary)
   - `APP_URL` = `http://localhost:3000` (temporary)
4. **Settings → Networking → Generate Domain.** You get a URL like `https://xxxx.up.railway.app`. **This is your backend URL.**
5. Open `https://<backend-url>/api/health`. It should return `status: ok`. The first deploy also applies the database migrations.

### Step 3: Deploy the frontend on Vercel
1. Vercel → **Add New Project** → import the repo → **Root Directory = `frontend`**.
2. **Environment Variables** (from `frontend/.env.local.example`, `# PROD:` values):
   - `NEXT_PUBLIC_API_URL` = the Railway URL from step 2.4
   - `NEXT_PUBLIC_SOCKET_URL` = the same Railway URL
   - `NEXT_PUBLIC_RAZORPAY_KEY_ID` = your Razorpay public key
3. Deploy. You get `https://yourapp.vercel.app`. **This is your frontend URL.**

### Step 4: Tell the backend the frontend's address (important)
In Railway → Variables, change:
- `ALLOWED_ORIGINS` = `https://yourapp.vercel.app` (add `,https://*.vercel.app` to allow preview URLs)
- `APP_URL` = `https://yourapp.vercel.app`

Railway redeploys automatically. Without this step, the browser shows "Network Error" (blocked by CORS).

### Step 5: Add the first data
From your computer, run the seed against the cloud database (once):
set `DATABASE_URL` to the cloud string in `backend/.env`, then `cd backend && npm run prisma:seed`. Then change `.env` back to local. **Change the demo passwords before real users arrive.**

### Step 6: Test
Open the Vercel URL → register or log in → open chat (checks Socket.io).

## If a URL changes later: what to update
| What changed | Update here | Then |
|---|---|---|
| Backend (Railway) URL, e.g. new domain | Vercel: `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_SOCKET_URL` | **Redeploy Vercel** (these values are baked in at build time) |
| Frontend (Vercel) URL or custom domain | Railway: `ALLOWED_ORIGINS` and `APP_URL` | Railway redeploys by itself |
| Database host or password | Railway: `DATABASE_URL` | Automatic redeploy |
| Stripe webhook | Stripe dashboard → point it to `https://<backend-url>/api/v1/payments/...` | none |

No code changes are needed in any of these cases.

## Redis
`REDIS_ENABLED=false` (current setting): no Redis is needed. The app uses an in-memory store for password-reset tokens and caching. This is fine for **one** backend instance. If you later run several instances or want persistence, set `REDIS_ENABLED=true` and `REDIS_URL`.

## Good to know
- **Cookies across two domains:** production cookies use `SameSite=None; Secure` automatically. Browsers that block third-party cookies can still break login. The robust fix is a custom domain: `app.yourdomain.com` (Vercel) and `api.yourdomain.com` (Railway).
- **Socket.io** runs on Railway (a long-running server). It does not run on Vercel.
- A Railway restart clears the in-memory store, so pending password-reset links stop working. Users simply request a new one.
- Never commit `.env` files. Secrets live only in the Railway and Vercel dashboards.
