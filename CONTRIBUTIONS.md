# Contributions

## Team

This capstone was done **solo**. There is one contributor.

| Contributor | GitHub | Role |
|---|---|---|
| Shelton Wafula Sifuna | [@shelaw359](https://github.com/shelaw359) | Everything: product owner, developer, tester, deployer and documenter |

Because there was one contributor, there are no pull requests or code reviews from teammates, and no teammates to write peer evaluations for. The commit history on `main` shows the project growing step by step: https://github.com/shelaw359/automated-school-fees-management-system/commits/main

---

## What I did

### Product and planning
- Chose the domain and the problem: school fee management for a secondary school, aligned to SDG 4 (Quality Education) and SDG 16.
- Set the school context for the system: Kenya's CBC structure with **Form 1 to Form 3 only**, **four streams** (East, West, North and South) per form, **no stream changes** after admission, and **parents with several children** who must see all of them.
- Started from my original, larger proposal, then **cut its scope** to a finished, working core because of time: dropped SMS, scheduled reports, M-Pesa integration and the extra dashboards, and chose email fee reminders as the advanced feature.
- Made the design decisions along the way: fees are set per form (not per stream), streams are a lookup table, forms are fixed, students who leave are marked inactive instead of deleted, no public sign-up (the school creates accounts), and amounts shown in Kenyan shillings.
- Added later requirements: the installable app (PWA) and the change-your-own-password feature.

### Backend (`api/`)
- NestJS API with 13 feature modules: authentication and roles, users, parents, students, streams, academic calendar, fee structures, invoices, payments, receipts, reminders, reports and the audit log.
- PostgreSQL schema and migrations with Prisma, plus the demo seed, the safety guard that stops it running against a non-local database, and a bootstrap script for real use.
- The money logic: exact decimal arithmetic, verified-only balances, one-transaction verification, sequential receipt numbers, duplicate and overpayment checks.
- Parent privacy rules (ownership checks on every parent route) and the protected-by-default security model.

### Frontend (`client/`)
- React and Tailwind interface with a landing page, two login pages, the parent portal, the bursar, principal and administrator screens, printable receipts, and a consistent, responsive design in a chosen colour palette.
- An installable app: manifest, service worker (which never stores fee data), offline page and generated icons.

### Testing
- Unit tests for the money helpers, payments, receipts, reminders, reports, email and password change.
- End-to-end tests against a separate test database for roles, parent privacy, fees, invoices, payments (including simultaneous verification), reminders, reports, administration and passwords.
- Manual testing of every screen and rule on my computer and on the live site, using the REST Client request files and the browser.

### Deployment and operations
- Set up the Render database and API, the Vercel web app, the environment variables and secrets, the CORS setting, the daily GitHub Actions reminder schedule, and loaded the live demo data.
- Diagnosed and fixed the deployment problems listed in `DEPLOYMENT.md`.

### Documentation
- README, DEPLOYMENT.md, this file, the screenshots, and the submission document.

---

## Use of AI assistance

I used an AI assistant (Claude, by Anthropic) throughout this project, in one continuing conversation. Being open about this is part of an honest contribution log.

- **What the assistant did:** it drafted most of the source code, the tests and the first versions of the documents, from the requirements and decisions I gave it.
- **What I did:** I decided what to build and what to cut, answered its design questions, ran every command on my own computer, reported the errors I hit so they could be fixed, tested each feature by hand against the running system, created and configured the hosting accounts and settings, and approved each step before moving on.
- **What I verified:** the automated tests pass on my machine, the production build runs locally, and the deployed system works end to end at https://edufees.vercel.app.