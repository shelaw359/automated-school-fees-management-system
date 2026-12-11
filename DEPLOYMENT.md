# Deployment

This document records how EduFees was deployed, the settings used, the problems met along the way and how they were solved, and how to maintain and reset the live demo.

## Overview

| Part | Where it runs | Address |
|---|---|---|
| Web app (`client/`) | Vercel | https://edufees.vercel.app |
| API (`api/`) | Render web service, Frankfurt, free plan | https://automated-school-fees-management-system.onrender.com |
| Database | Render PostgreSQL 17, Frankfurt, free plan | private (reached through Render's internal network) |
| Daily reminders | GitHub Actions | `.github/workflows/reminders.yml` |

```
Browser / installed app --> Vercel (static React build)
        |
        +-- HTTPS + login token --> Render web service (NestJS) --> Render PostgreSQL
                                          ^
GitHub Actions, 05:00 UTC (08:00 EAT) ----+  POST /reminders/run-scheduled with a secret key
```

Both Render services are in the **same region (Frankfurt)** so the API reaches the database over Render's private network.

Render and Vercel both redeploy automatically whenever `main` is pushed to GitHub, so only push code that builds and passes the tests.

---

## Part 1: The API and database (`api/`)

### 1. Check the production build locally first

```bash
cd api
npm run build
node dist/main.js        # then open http://localhost:3000/health
```

This confirmed the compiled entry point is `dist/main.js`, which is used in the start command below.

### 2. Create the database on Render

New, Postgres, then:

| Setting | Value |
|---|---|
| Name | `edufees-db` |
| Database | `school_fees_management` |
| Region | Frankfurt (EU Central) |
| PostgreSQL version | 17 |
| Instance type | Free |

From the database page, two addresses are used:
- **Internal Database URL**: given to the API (fast, private, no SSL setting needed).
- **External Database URL**: used only from a developer's computer, to load the demo data.

### 3. Create the API web service on Render

New, Web Service, connected to the GitHub repository:

| Setting | Value |
|---|---|
| Name | `edufees-api` |
| Region | Frankfurt (same as the database) |
| Branch | `main` |
| Root Directory | `api` |
| Runtime | Node |
| Build Command | `npm ci --include=dev && npx prisma generate && npm run build` |
| Start Command | `npx prisma migrate deploy && node dist/main.js` |
| Health Check Path | `/health` |
| Instance type | Free |

Why these commands:
- `npm ci --include=dev` installs the build tools (the Nest CLI, TypeScript and the Prisma CLI), which are development dependencies.
- `npx prisma generate` is required **before** the build. The Prisma client is generated code and is not committed to git, so a fresh build has no client until it is generated.
- `npx prisma migrate deploy` at start-up applies the committed migrations safely and non-interactively. (`migrate dev` is for local development only and must never be used against a live database.)

### 4. Environment variables (API)

| Variable | Value |
|---|---|
| `NODE_VERSION` | `24` |
| `DATABASE_URL` | the **Internal** Database URL from Render |
| `JWT_SECRET` | a long random value, different from the local one |
| `CRON_SECRET` | another long random value (the same value is stored as a GitHub secret) |
| `FRONTEND_URL` | `https://edufees.vercel.app,http://localhost:5173` |
| `SCHOOL_NAME` | `Demo Secondary School` |
| `REMINDER_INTERVAL_DAYS` | `7` |

Secrets were generated with a random-bytes command and are stored only in Render and GitHub. They are not in the repository. To generate one in PowerShell:

```powershell
$b = New-Object byte[] 48; (New-Object Security.Cryptography.RNGCryptoServiceProvider).GetBytes($b); [Convert]::ToBase64String($b).TrimEnd('=').Replace('+','-').Replace('/','_')
```

No email key is set on the live demo, so reminders are recorded and logged on the server (marked "Logged only" in the app). To send real emails, add `RESEND_API_KEY` (and optionally `EMAIL_FROM` and `EMAIL_REDIRECT_TO`).

### 5. Load the demo data

The free Render plan has no shell, so the seed runs from a developer's computer against the **External** Database URL, after the API's first start has created the tables:

```powershell
cd api
$env:DATABASE_URL = Read-Host "Paste the External Database URL"
$env:DATABASE_SSL = "true"
$env:ALLOW_DEMO_SEED = "true"
$env:SEED_PASSWORD = "School@2026"
npx tsx prisma/seed.ts
Remove-Item Env:DATABASE_URL, Env:DATABASE_SSL, Env:ALLOW_DEMO_SEED, Env:SEED_PASSWORD
```

Safety built in: the seed refuses to run against any database that is not on `localhost` unless `ALLOW_DEMO_SEED=true` is set on purpose. Close the terminal afterwards so those settings cannot leak into later commands.

### 6. Check the API

- `https://automated-school-fees-management-system.onrender.com/health` returns `{"status":"ok"}`.
- A login request for `bursar@school.test` returns a token and the user.

---

## Part 2: The web app (`client/`)

### 1. Create the project on Vercel

Add New, Project, import the GitHub repository, then:

| Setting | Value |
|---|---|
| Framework preset | Vite |
| Root Directory | `client` |
| Build Command | `npm run build` |
| Output Directory | `dist` |

### 2. Environment variables (web app)

| Variable | Value |
|---|---|
| `VITE_API_URL` | `https://automated-school-fees-management-system.onrender.com` (no trailing slash) |
| `VITE_SHOW_DEMO_ACCOUNTS` | `true` |

These are baked into the app **at build time**, so changing them needs a redeploy.

### 3. Single-page-app routing and the installable app

- `client/vercel.json` rewrites every path to `index.html`, so refreshing a deep link such as a child's account page does not give a 404. (`client/public/_redirects` does the same on Netlify.)
- The same file stops browsers from caching `sw.js`, so a new version of the service worker is always picked up.
- The app is an installable PWA: `public/manifest.webmanifest`, `public/sw.js`, `public/offline.html` and generated icons in `public/icons/`. It works over HTTPS on Vercel automatically.

### 4. Allow the web app to call the API (CORS)

The API only accepts browser requests from the addresses in `FRONTEND_URL`. After the Vercel address existed, `FRONTEND_URL` was updated on Render and the service redeployed.

---

## Part 3: The daily reminder schedule

Render's free plan puts the API to sleep, so a built-in timer inside the API would not be reliable. Instead, a GitHub Actions workflow calls the API every morning:

- File: `.github/workflows/reminders.yml`
- Schedule: `0 5 * * *` (05:00 UTC, which is 08:00 in Kenya)
- It sends `POST /reminders/run-scheduled` with the header `x-cron-secret`, retrying for several minutes to give a sleeping API time to wake.
- Repository secrets required (Settings, Secrets and variables, Actions): `API_URL` and `CRON_SECRET` (the same value as on Render).
- It can also be run by hand from the **Actions** tab (Run workflow).

An invoice is reminded at most once every 7 days, so running it twice in one day is harmless. GitHub pauses scheduled workflows in a repository with no activity for 60 days.

---

## After every deployment: a quick check

1. Open https://edufees.vercel.app (allow a minute if the API was asleep).
2. Sign in as `jane.kamau@school.test`, open a child's account and a receipt.
3. Sign in as the bursar, record a payment, verify it, and see the receipt number.
4. Sign in as the principal (the report loads) and as the administrator (Users and Activity load).
5. Refresh on a deep link (for example a child's account page) and confirm there is no 404.
6. On a phone, confirm the app can be installed.

---

## Issues met and how they were fixed

| Issue | Cause | Fix |
|---|---|---|
| Login in the browser was blocked with a CORS error | The API only allowed `localhost`, so it sent no permission header for the Vercel address | Set `FRONTEND_URL` on Render to the Vercel address (no trailing slash, no quotes) and let Render redeploy. Check with a request that sends an `Origin` header |
| The seed failed with "Invalid URL" | The placeholder text was left in the command instead of the real database address | The seed command now asks for the address with a prompt (`Read-Host`) and checks it looks like a database URL |
| The first request after a quiet period failed or hung | The free API sleeps after about 15 minutes idle and takes up to a minute to wake | The web app pings `/health` as soon as it loads, the request limit was raised to 60 seconds, and the sign-in page explains the wait |
| A fresh build had no database client | The Prisma client is generated code and is not committed | The build command runs `npx prisma generate` before the build |
| Build tools were missing during the build | They are development dependencies | `npm ci --include=dev` in the build command |
| Unsure of the compiled entry file | The TypeScript output folder layout can differ | Built locally first and confirmed `dist/main.js` before setting the start command |
| Connecting to the live database from a laptop needs SSL | The external address requires an encrypted connection | `DATABASE_SSL=true` makes the seed use SSL. The API itself uses the internal address and needs no extra setting |
| Refreshing a deep link on Vercel showed a 404 | The host looked for a file at that path | `vercel.json` rewrite to `index.html` |
| A local database login failed with an authentication error (development) | A special character in the password was not URL-encoded in `DATABASE_URL` | The password was re-entered through a script that encodes it, and the connection was verified with `psql` before running migrations |

---

## Keeping the live demo healthy

### Deploying a change
Push to `main`. Render rebuilds the API (it applies any new migrations when it starts) and Vercel rebuilds the web app. Watch the Render **Logs** until `Nest application successfully started`.

### Resetting the demo data
If the demo data gets messy, wipe the live database and load it again. **Only ever run this against the demo database, never against a real school's data.**

```powershell
cd api
$env:DATABASE_URL = Read-Host "Paste the External Database URL"
@'
TRUNCATE TABLE "AuditLog","ReminderLog","Receipt","Payment","Invoice","FeeItem","FeeStructure","Student","Term","AcademicYear","Stream","User" RESTART IDENTITY CASCADE;
'@ | psql $env:DATABASE_URL
$env:DATABASE_SSL = "true"
$env:ALLOW_DEMO_SEED = "true"
$env:SEED_PASSWORD = "School@2026"
npx tsx prisma/seed.ts
Remove-Item Env:DATABASE_URL, Env:DATABASE_SSL, Env:ALLOW_DEMO_SEED, Env:SEED_PASSWORD
```

To clear only the reminder history, so the **Send reminders now** button has people to remind again:

```powershell
$env:DATABASE_URL = Read-Host "Paste the External Database URL"
'DELETE FROM "ReminderLog";' | psql $env:DATABASE_URL
Remove-Item Env:DATABASE_URL
```

### Free plan limits

- **The API sleeps** after about 15 minutes without traffic, and the first request then takes up to a minute.
- **The free database expires 30 days after it was created** and has no backups. It was created on 9 to 10 December 2026, so it expires on or around **9 January 2027** (the exact date is shown on the database page in the Render dashboard). Render keeps an expired database for a short grace period before deleting it.
- **If the database has expired**, create a new free database, set the new Internal Database URL as `DATABASE_URL` on the API service (the API recreates the tables when it restarts), then load the demo data again as in Part 1, step 5.
- Render blocks outgoing email ports on free instances, which is why real email goes through a web API (Resend) and not SMTP.

### Moving to real use

Use a separate, empty database on a paid plan with backups and a paid always-on API (so reminders and sign-in are fast). Create the first administrator with `npm run db:bootstrap` (it needs `ADMIN_EMAIL` and `ADMIN_PASSWORD`, and optionally `STREAMS`), hide the demo box with `VITE_SHOW_DEMO_ACCOUNTS=false`, set a `RESEND_API_KEY`, and obtain the school's written permission and data protection compliance before entering any real student or parent information.