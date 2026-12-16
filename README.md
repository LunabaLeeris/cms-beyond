# Beyond AI University — School Landing Page & Staff CMS

![Beyond AI University Landing Page](docs/hero-preview.jpg)

A full-stack, public school website and role-based Staff CMS built for **Beyond AI University** (a hands-on youth tech academy for ages 8–18).

## Tech Stack

- **Framework:** Next.js 15 (App Router) + React 19 + TypeScript
- **Styling:** Tailwind CSS v4 (`Plus Jakarta Sans` & `JetBrains Mono`)
- **Database & ORM:** PostgreSQL 16 (Docker Compose) + Prisma 6
- **Authentication & RBAC:** Better Auth (`HttpOnly` sessions, `scrypt` password hashing, `ADMIN` / `EDITOR` roles)
- **Validation & Testing:** Zod + Vitest + React Testing Library

---

## Prerequisites

Make sure the following tools are installed on your machine before starting:

- **[Git](https://git-scm.com/downloads)** — to clone the repository
- **[Node.js 20+ (LTS)](https://nodejs.org/)** *(includes `npm`)* — verify with `node -v`
- **[Docker Desktop](https://www.docker.com/products/docker-desktop/)** *(includes Docker Compose)* — verify with `docker --version` and make sure the **Docker Desktop app is open and running** before Step 4

---

## Quick Setup (Local)

### 1. Clone the repository

```bash
git clone https://github.com/LunabaLeeris/cms-beyond.git
cd cms-beyond
```

### 2. Install dependencies

```bash
npm install
```

### 3. Create `.env` from `.env.example`

```bash
# macOS / Linux
cp .env.example .env

# Windows (PowerShell)
Copy-Item .env.example .env
```

Update `BETTER_AUTH_SECRET` in `.env` to a random string of at least 32 characters (required for production builds):

```bash
# Generate a 32-byte hex secret with Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

The default `DATABASE_URL` and `TEST_DATABASE_URL` in `.env.example` already match `docker-compose.yml` (`127.0.0.1:5432`).

### 4. Start PostgreSQL 16

Open **Docker Desktop** and wait until the Docker engine shows as running, then run:

```bash
docker compose up -d
```

This starts a loopback-only PostgreSQL 16 container and automatically creates both the main database (`beyond_ai_cms`) and an isolated test database (`beyond_ai_cms_test`).

### 5. Generate Prisma client, run migrations, and seed demo data

```bash
npm run setup
```

`npm run setup` runs `prisma generate`, `prisma migrate deploy`, and an idempotent seed script (`prisma/seed.ts`) that populates:

- Staff `ADMIN` and `EDITOR` accounts
- Site branding, Hero Studio configuration, 8 landing sections, 4 campus stats, and 5 FAQ items
- 4 published programs + 1 draft program (to verify draft isolation)
- 4 published news/event items + 1 draft item
- 15 campus illustrations loaded into the Cloud Media Library (`uploads/`)
- 28 days of sample privacy-first analytics events and initial audit log records

### 6. Start the application

```bash
# Development server
npm run dev
```

Or run an optimized production server:

```bash
npm run build
npm run start
```

Open **`http://localhost:3000`** in your browser.

---

## Seeded Staff CMS Accounts

Sign in at **`http://localhost:3000/admin/login`** (or click **Staff CMS** in the top navigation bar):

| Role | Email | Password | Permissions |
| --- | --- | --- | --- |
| **ADMIN** | `admin@beyondai.edu` | `BeyondAI-Admin-2026!` | Full CMS access including Site/Hero/FAQ settings, Staff Users RBAC, and Audit Log |
| **EDITOR** | `editor@beyondai.edu` | `BeyondAI-Editor-2026!` | Overview & Analytics, Landing Sections, Programs, News & Events, and Media Library (Admin routes return `403`) |

---

## Key Areas to Explore

- **Public Site (`/`, `/programs/[slug]`, `/news/[slug]`):** Configurable full-screen Hero with animated canvas backdrop, `<twinkle>word</twinkle>` sparkle tags, wavy bottom separator, age-group program filters, News & Workshops carousel, Why Choose Us editorial section, FAQ accordion, rate-limited Contact form, and zero-cookie first-party analytics.
- **Staff CMS (`/admin`):**
  - **Overview & Analytics (`/admin`):** 7d / 30d / All-Time KPIs, 14-day Daily Traffic & Engagement chart, Desktop vs. Mobile split, Top Content Engagement, quick Landing Section toggles, and Recent Audit Activity.
  - **Landing Sections (`/admin/sections`):** Drag-and-drop section reordering, visibility toggles, and editable headings/subtitles with explicit Save and live responsive preview.
  - **Programs & News (`/admin/programs`, `/admin/news`):** Modal-based CRUD editors with auto-slugs, XSS-safe Markdown preview, Draft/Published workflow, and Desktop/Tablet/Mobile live preview.
  - **Media Library (`/admin/media`):** Folder organization, verified raster uploads (`.jpg`, `.png`, `.webp`, `.avif` up to 2 MB with server-side magic-byte inspection, SVG blocked, UUID storage outside `public/`), external HTTPS image support, and usage tracking.
  - **Admin Governance (`/admin/settings`, `/admin/users`, `/admin/audit`):** Site Branding, Hero Studio, Campus Stats, compact draggable FAQ editor, Staff RBAC with last-active-Admin lockout protection, and read-only Audit Log with CSV export.

---

## Running Tests & Verification

Push the Prisma schema to the isolated test database first (only needed once or after schema changes):

```bash
npm run db:test:push
```

Then run the full test suite and static checks:

```bash
npm test
npm run typecheck
npm run lint
```

---

## Troubleshooting

- **Port `5432` already in use:** Change `POSTGRES_PORT` in `.env` (for example to `5433`) and update the port in `DATABASE_URL` and `TEST_DATABASE_URL`, then run `docker compose up -d`.
- **Windows `EPERM` during `prisma generate`:** Stop `npm run dev` before running `npx prisma generate` so the Prisma query engine binary is not locked.
- **Reset local database to a clean seeded state:**
  ```bash
  docker compose down -v
  docker compose up -d
  npm run setup
  ```
