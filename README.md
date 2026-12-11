# EduFees: Automated School Fees and Financial Management System

EduFees is a web application that lets a secondary school manage student fees, payments, receipts and balances in one place, and lets parents check their children's fee accounts themselves. It is built for a school that follows Kenya's CBC structure: **Form 1 to Form 3, with four streams (East, West, North and South) in every form.**

**Capstone project:** Full Stack Software Engineering, Week 6. Built solo by Shelton Wafula Sifuna.
**UN Sustainable Development Goals:** SDG 4 (Quality Education), supporting SDG 16 (Peace, Justice and Strong Institutions).

---

## Live demo

| | Address |
|---|---|
| Web app | https://edufees.vercel.app |
| API health check | https://automated-school-fees-management-system.onrender.com/health |
| Source code | https://github.com/shelaw359/automated-school-fees-management-system |

> **The first request can take up to a minute.** The API runs on a free hosting plan that goes to sleep when idle. The web app wakes it as soon as the page opens, and the sign-in page tells you to wait. After that it is fast.

> **The demo uses fictional data.** Please do not enter real names or personal information.

### Demo accounts

The password for every demo account is `School@2026`.

| Role | Email | What to look at |
|---|---|---|
| Parent | `jane.kamau@school.test` | Two children (Brian, Form 3 West, and Mary, Form 1 East), a combined balance, receipts |
| Parent | `peter.otieno@school.test` | One child (Faith, Form 2 North) with a pending M-Pesa payment |
| Parent | `grace.wanjiru@school.test` | Kevin is paid in full, Amina still owes |
| Bursar | `bursar@school.test` | Register families, set fees, record and verify payments, send reminders |
| Principal | `principal@school.test` | Read-only fee collection report and arrears by form and stream |
| Administrator | `admin@school.test` | Staff accounts, school calendar, streams, activity log |

Parents sign in at **Parent Portal Login**. Staff sign in at **Staff Login**. Please do not change the demo passwords, so the next visitor can sign in.

### Try it in five minutes

1. Open the web app, choose **Parent Portal Login**, open **Demo accounts**, pick **Jane Kamau** and sign in.
2. See the combined balance and the two children. Open **Brian's** account (it shows *Partly paid* and *Overdue*), open his receipt and press **Print receipt**.
3. Log out. Choose **Staff Login** and sign in as the **bursar**. Open **Invoices**, open **Mary Kamau's** invoice and record a payment of `5000` by M-Pesa with a new reference such as `MPESA-DEMO-1`. It is *Pending* and the balance does not change yet.
4. Open **Payments**, press **Verify**. The balance updates and a numbered receipt is issued automatically.
5. Sign in again as Jane. Mary's balance has dropped and the new receipt is there.
6. Sign in as the **principal** for the collection report, and as the **administrator** for Users, Setup and the Activity log, which shows everything you just did.

---

## Screenshots

| | |
|---|---|
| ![Landing page](docs/screenshots/01-landing.png) **Landing page** | ![Parent login](docs/screenshots/02-parent-login.png) **Parent login with demo accounts** |
| ![Parent overview](docs/screenshots/03-parent-overview.png) **Parent portal: combined balance and children** | ![Child account](docs/screenshots/04-child-account.png) **A child's account with payments and receipts** |
| ![Receipt](docs/screenshots/05-payment-receipt.png) **Printable receipt** | ![Phone view](docs/screenshots/06-mobile-view.png) **The parent portal on a phone** |
| ![Fees](docs/screenshots/07-fees-management.png) **Fees set per form and term** | ![Invoices](docs/screenshots/08-invoices.png) **Invoices with filters** |
| ![Record payment](docs/screenshots/09-record-payment.png) **Recording a payment** | ![Verify payments](docs/screenshots/10-verify-payments.png) **Verify or reject payments** |
| ![Reminders](docs/screenshots/11-bursar-fee-reminders.png) **Fee reminders: overdue accounts and reminder history** | ![Principal report](docs/screenshots/12-principal-report.png) **Principal: fee collection report** |
| ![Users](docs/screenshots/13-user-management.png) **Administrator: users** | ![Activity log](docs/screenshots/14-activity-log.png) **Administrator: activity log** |

---

## What it does

### The problem

Many schools still track fees in payment books and spreadsheets. That causes calculation errors, slow receipts, no clear view of who owes what, parents who must visit the school just to ask for their balance, and weak records. Unclear fee records and surprise balances are also a common reason learners are sent home, which is why this project supports **SDG 4**. Every financial action is recorded and every payment has a receipt, which supports **SDG 16**.

### Features by role

**Parent** (self-service portal)
- See every linked child and one **combined balance** across all of them
- Open a child's fee account: invoices per term, payments with status, and receipts
- View and print numbered receipts
- See the fee reminders the school has sent
- Change their own password
- Install the portal on a phone like an app

**Bursar** (daily fee work)
- Register parents (with a starting password shown once) and students, and link them
- Set fees for each form and term, then create every student's invoice in one step
- Record payments (cash, bank transfer, M-Pesa reference), then **verify or reject** them
- Search and filter invoices and payments, open any receipt
- Preview who is due a reminder and send reminders
- View the fee collection report

**Principal** (oversight, read-only)
- Fee collection report for any term: billed, collected, outstanding, collection rate
- Results by form, by stream and by class, overdue invoices, and how fees were paid
- Read the students, fees, invoices, payments and reminders

**Administrator**
- Create staff accounts, edit them, reset passwords, activate and deactivate
- Manage the academic years, terms and streams
- Read the **activity log** of important actions

### Automation

1. **Balances** are calculated by the system from verified payments. Nobody calculates them by hand.
2. **Receipts** are issued automatically when a payment is verified, with sequential unique numbers (for example `RCT-2026-000003`).
3. **Invoices** for a whole term are generated in one action, skipping students who already have one.
4. **Fee reminders** (the advanced feature) automatically identify parents with overdue fees and prepare one message per parent listing each child, at most once every 7 days per invoice. They run automatically every morning at 08:00 East Africa Time through a scheduled GitHub Actions job, and the bursar can also trigger them on demand. Every reminder is recorded in the system (one history entry per invoice).

   **Email delivery limitation:** Real email delivery is supported through the Resend API when a valid API key is configured. In the live demonstration, no Resend API key is configured, so reminders are generated, recorded and logged in the system but are not actually delivered to parents by email.
5. **The activity log** records every important action automatically.

### Business rules the system enforces

- A payment only changes the balance after it is **verified**. Pending and rejected payments never do.
- A payment cannot be more than the outstanding balance, and a payment reference can only be recorded once (whatever its letter case).
- Verifying a payment, updating the invoice and issuing the receipt happen together or not at all. Two people verifying the same payment at the same moment cannot double count it.
- Fees cannot be changed once invoices exist for that form and term.
- A parent can only ever see their own children. Asking for another family's child answers "not found".
- A student keeps the same stream until they leave. Students who leave are marked inactive, which stops invoices but keeps their history.
- Money is stored and calculated as exact decimals (whole cents), never floating-point numbers. All amounts are in Kenyan shillings (KSh).

---

## Tech stack

| Area | Technology |
|---|---|
| Frontend | React 19, Vite 8, TypeScript, Tailwind CSS 4, React Router, Axios, lucide-react icons |
| Installable app | Web app manifest, service worker, generated icons (a PWA) |
| Backend | NestJS 12, TypeScript, REST API |
| Database | PostgreSQL 17, Prisma 7 (with the PostgreSQL driver adapter) |
| Authentication | JWT with Passport, bcryptjs password hashing |
| Validation | class-validator and class-transformer |
| Testing | Vitest (unit and end-to-end), Supertest |
| Hosting | Render (API and database), Vercel (web app) |
| Automation | GitHub Actions (daily reminder schedule) |
| Email | Resend web API, optional. Without a key, reminders are recorded and logged only |

### How the pieces fit

```
Browser or installed app  --HTTPS + login token-->  NestJS API (Render)  -->  PostgreSQL (Render)
  React app on Vercel                                      ^
                                                           |
                  GitHub Actions, daily 08:00 EAT --secret key--> POST /reminders/run-scheduled
```

---

## Project structure

```
automated-school-fees-management-system/
  api/                          NestJS backend
    prisma/                     schema.prisma, migrations/, seed.ts, bootstrap.ts, seed-guard.ts
    src/
      academic/                 academic years and terms
      audit/                    activity log
      auth/                     login, token check, role guard, change password
      common/                   money helpers, formatting
      fee-structures/           fees per form and term
      invoices/                 invoice generation, lists, parent account views
      parents/                  parent accounts
      payments/                 record, verify, reject
      prisma/                   database service
      receipts/                 receipts for staff and parents
      reminders/                reminder rules, email service, scheduler endpoint
      reports/                  fee collection report
      streams/  students/  users/
    test/                       end-to-end tests (*.e2e-spec.ts) and helpers in utils/
    requests/                   VS Code REST Client files (*.http), one per feature
  client/                       React frontend
    public/                     favicon, web manifest, service worker, offline page, icons
    scripts/make-icons.mjs      generates the app icons from the logo
    src/
      auth/  components/  config/  lib/  pages/
  docs/screenshots/             screenshots used in this README
  .github/workflows/reminders.yml   daily reminder schedule
  README.md  DEPLOYMENT.md  CONTRIBUTIONS.md
```

### Data model

`User` (roles: ADMIN, PRINCIPAL, BURSAR, PARENT) | `AcademicYear` and `Term` | `Stream` | `Student` (form, stream, one guardian) | `FeeStructure` and `FeeItem` (per form and term) | `Invoice` (one per student per term) | `Payment` (PENDING, VERIFIED, REJECTED) | `Receipt` (one per verified payment) | `ReminderLog` | `AuditLog`

---

## Getting started locally

### Prerequisites

- Node.js 22.12 or newer (developed on Node 24)
- PostgreSQL 16 or newer (developed on 17)
- Git

### 1. Get the code

```bash
git clone https://github.com/shelaw359/automated-school-fees-management-system.git
cd automated-school-fees-management-system
```

### 2. Set up the API

Create an empty database first, for example `school_fees_management`, with pgAdmin or `createdb school_fees_management`.

```bash
cd api
cp .env.example .env          # on Windows PowerShell: Copy-Item .env.example .env
```

Open `.env` and set at least `DATABASE_URL` (your PostgreSQL password), `JWT_SECRET` and `CRON_SECRET` (any long random strings). If your password contains special characters, URL-encode them.

```bash
npm install
npx prisma generate           # creates the Prisma client (it is not committed)
npx prisma migrate deploy     # creates the tables
npm run db:seed               # loads the demo data
npm run start:dev             # API on http://localhost:3000
```

### 3. Set up the web app

In a second terminal:

```bash
cd client
cp .env.example .env          # on Windows PowerShell: Copy-Item .env.example .env
npm install
npm run dev                   # app on http://localhost:5173
```

Open http://localhost:5173 and sign in with the demo accounts above.

### Environment variables

**API (`api/.env`)**

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string (required) |
| `JWT_SECRET` | Secret that signs login tokens (required) |
| `PORT` | Port the API listens on (default 3000) |
| `FRONTEND_URL` | Browser addresses allowed to call the API, comma separated (default `http://localhost:5173`) |
| `CRON_SECRET` | Key that protects the scheduled reminders endpoint |
| `REMINDER_INTERVAL_DAYS` | Days between reminders for the same invoice (default 7) |
| `SCHOOL_NAME` | Name used in reminder emails |
| `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_REDIRECT_TO` | Optional real email. Without a key, reminders are logged |
| `SEED_PASSWORD` | Optional password for the demo accounts (default `School@2026`) |
| `DATABASE_SSL` | Set to `true` only when connecting from outside Render's private network |
| `JWT_EXPIRES_IN_SECONDS` | Optional token lifetime (default 86400, which is 24 hours) |

**Web app (`client/.env`)**

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | Address of the API (default `http://localhost:3000`) |
| `VITE_SHOW_DEMO_ACCOUNTS` | Set to `false` to hide the demo accounts box on the login pages |

### Handy commands

| Where | Command | What it does |
|---|---|---|
| `api` | `npm run start:dev` | Run the API with reload |
| `api` | `npm test` | Unit tests |
| `api` | `npm run test:e2e` | End-to-end tests |
| `api` | `npm run build` | Compile for production |
| `api` | `npm run db:seed` | Load demo data (refuses non-local databases unless allowed) |
| `api` | `npm run db:bootstrap` | Create only an administrator and the streams, for real use |
| `client` | `npm run dev` | Run the web app |
| `client` | `npm run build` and `npm run lint` | Production build and lint |
| `client` | `npm run preview` | Serve the production build (use it to test installing the app) |

### Trying the API without the web app

`api/requests/` holds VS Code [REST Client](https://marketplace.visualstudio.com/items?itemName=humao.rest-client) files, one per feature (`auth.http`, `payments.http`, `reminders.http` and so on). Open one, press **Send Request**, and each file includes the failure cases that should be refused, labelled with the status they must return.

---

## Testing

Tests focus on the riskiest logic: money, permissions and parent privacy.

**Unit tests** (`api/src/**/*.spec.ts`, run with `npm test`) check single pieces with the database replaced by fakes: money arithmetic in whole cents, payment recording, verification and rejection, receipt numbering (including the Kenyan calendar year), report calculations, reminder selection and message building, the email service, and change password. There are 72 unit tests in 9 files.

**End-to-end tests** (`api/test/*.e2e-spec.ts`, run with `npm run test:e2e`) start the real application and send real HTTP requests to a separate database, `school_fees_test`, which is created automatically. A safety check refuses to run against any database whose name does not end in `_test`. There are 144 end-to-end tests in 7 files, covering:

- **Login and roles:** wrong passwords, tampered tokens, a deactivated user's old token, and a table of about 50 routes checked against every role.
- **Parent privacy:** a parent sees only their own children, accounts, summaries, receipts and reminders. Another family's child answers "not found".
- **Fees and invoices:** duplicate fee structures, fees locked once invoices exist, invoice generation that skips inactive students and never duplicates, and permanent streams.
- **Payments:** pending payments do not count, verification updates the balance and issues sequential receipts, double verification is refused, overpayments and duplicate references are refused, decimals stay exact, **two verifications at the same instant cannot double count**, and every invoice always equals the sum of its verified payments.
- **Reminders:** who is due, the once-a-week rule, paid or deactivated accounts skipped, the scheduler key, and each parent's own history.
- **Reports, administration and passwords:** report figures, account management rules, the activity log, the calendar, and changing your own password.

The web app is checked with `npm run build` (TypeScript) and `npm run lint`.

---

## Security and data integrity

- **Protected by default.** Every API route needs a valid login token unless it is explicitly marked public, so a forgotten guard fails closed. Roles are enforced on the server, not just hidden in the interface.
- **Parent privacy.** The parent's identity always comes from the login token, never from the request. Another family's data answers "not found", so a parent cannot even confirm it exists.
- **Passwords** are hashed with bcrypt and never returned. Deactivated accounts lose access on their very next request.
- **Input is validated** on every request, and unknown fields are dropped.
- **Exact money.** Decimal storage and whole-cent arithmetic.
- **All-or-nothing payments.** Verification runs in one database transaction with a guard against two requests racing, and receipt numbers are handed out one at a time.
- **Audit trail.** Staff and parent registrations, fee changes, invoice runs, payments, reminders and password changes are logged with who did them. The log can only be read, by the administrator.
- **Secrets** live in environment variables. The scheduled-reminders endpoint answers only to a secret key.
- **The installable app never stores fee data.** Its service worker ignores all API requests, so balances, receipts and parent details are always fetched live. Offline, it shows a friendly page instead of old data.

---

## Deployment

The web app is on Vercel, and the API and database are on Render, with a GitHub Actions schedule for reminders. **See [DEPLOYMENT.md](DEPLOYMENT.md)** for the steps taken, the environment variables, the issues met and how they were fixed, and how to reset the demo data.

## Using it for a real school

There is deliberately **no public sign-up**. Accounts are created by the school: the administrator creates staff, and the bursar registers parents and links them to their children. That keeps one family's records away from another. For a real deployment:

1. Use a new, empty database (not the demo one) and run `npm run db:bootstrap` once to create the first administrator and the streams.
2. The administrator adds the academic year and terms, then creates the bursar's and principal's accounts.
3. The bursar registers parents and students, sets fees and creates invoices.
4. Set `VITE_SHOW_DEMO_ACCOUNTS` to `false`, update the school details in `client/src/config/site.ts`, and add a `RESEND_API_KEY` for real reminder emails.
5. Get the school's written permission and follow Kenya's Data Protection Act (2019) before entering real student or parent data. Use a paid always-on host with database backups. The free hosting used for this demo has neither.

## Known limitations and future work

- **Payments are recorded by the bursar.** M-Pesa Daraja integration (STK Push from the parent portal) and SMS reminders are planned, not built.
- **No refunds or reversals** of verified payments, and one person can both record and verify a payment (a two-person rule would suit a larger school).
- **No "forgot password" email link.** Users can change their own password, and the administrator can reset it. After a password change, other devices stay signed in until their session expires (24 hours).
- **No login rate limiting** yet.
- **No automatic promotion** of students between forms. The bursar edits the form. The school structure (Form 1 to 3, one guardian per student) is fixed for this CBC school.
- **Reminder emails** are only logged on the live demo, because no email key is configured there.
- **Reports** are viewed and printed on screen. Scheduled report generation is not built.
- **API documentation** is provided as the REST Client files and the endpoint list below, not as Swagger.
- **Hosting limits (free plans):** the API sleeps when idle, and the free database expires 30 days after it was created. See DEPLOYMENT.md.

---

## API overview

All routes need a login token unless marked public. "Staff" means administrator, principal and bursar.

| Area | Routes | Who |
|---|---|---|
| Health | `GET /health` | public |
| Auth | `POST /auth/login` (public), `GET /auth/me`, `PATCH /auth/password` | any signed-in user |
| Users | `GET/POST /users`, `GET/PATCH /users/:id`, `PATCH /users/:id/status`, `PATCH /users/:id/password` | administrator |
| Parents | `GET/POST /parents`, `GET/PATCH /parents/:id` | bursar, administrator |
| Students | `GET /students`, `GET /students/:id` | staff |
| | `POST /students`, `PATCH /students/:id` | bursar, administrator |
| Streams | `GET /streams` / `POST /streams` | any signed-in user / administrator |
| Calendar | `GET /academic-years` / `POST /academic-years`, `POST /academic-years/:id/terms` | any signed-in user / administrator |
| Fees | `GET /fee-structures`, `GET /fee-structures/:id` | staff |
| | `POST /fee-structures`, `PUT /fee-structures/:id/items` | bursar, administrator |
| Invoices | `GET /invoices`, `GET /invoices/:id` | staff |
| | `POST /invoices/generate` | bursar, administrator |
| Payments | `GET /payments`, `GET /payments/:id` | staff |
| | `POST /payments`, `POST /payments/:id/verify`, `POST /payments/:id/reject` | bursar, administrator |
| Receipts | `GET /receipts/:receiptNumber` | staff |
| Reminders | `GET /reminders`, `GET /reminders/preview` | staff |
| | `POST /reminders/run` | bursar, administrator |
| | `POST /reminders/run-scheduled` | secret key (used by GitHub Actions) |
| Reports | `GET /reports/summary?termId=` | staff |
| Activity log | `GET /audit-logs` | administrator |
| Parent portal | `GET /my/children`, `/my/children/:id`, `/my/children/:id/account`, `/my/summary`, `/my/receipts/:receiptNumber`, `/my/reminders` | parent |

---

## Documentation

- [README.md](README.md): this file
- [DEPLOYMENT.md](DEPLOYMENT.md): how it was deployed, issues resolved, how to reset the demo
- [CONTRIBUTIONS.md](CONTRIBUTIONS.md): who built what

## Credits

Built by **Shelton Wafula Sifuna** ([@shelaw359](https://github.com/shelaw359)). The logo, app icons and illustrations are drawn in code, so there are no third-party images or fonts. This is an educational project, and all names and figures in the demo are fictional.
