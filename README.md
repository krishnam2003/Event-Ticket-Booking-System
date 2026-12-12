# EventPulse — Event Ticket Booking System

A full-stack, production-quality **Event Ticket Booking System** built with Node.js, TypeScript, Express, PostgreSQL, Prisma ORM, React, Vite, and Tailwind CSS. Engineered using strict Test-Driven Development (TDD), role-based access control (RBAC), and PostgreSQL transaction-level atomic seat locking so ticket overselling is impossible under concurrent load.

---

## Table of Contents

1. [Project Overview & Features](#1-project-overview--features)
2. [Technology Stack](#2-technology-stack)
3. [Architecture](#3-architecture)
4. [Prerequisites](#4-prerequisites)
5. [Installation & Environment Setup](#5-installation--environment-setup)
6. [Database Setup, Migrations & Admin Seed](#6-database-setup-migrations--admin-seed)
7. [Running the Application](#7-running-the-application)
8. [Running Automated Tests](#8-running-automated-tests)
9. [API Documentation](#9-api-documentation)
10. [Test Report & Results](#10-test-report--results)
11. [Screenshots](#11-screenshots)
12. [My AI Usage](#my-ai-usage)

---

## 1. Project Overview & Features

### Public & Customer Capabilities
- **Browse & Discover Events:** Public home page and searchable, filterable, sortable, paginated event catalog (`GET /api/events`).
- **Event Details & Live Availability:** Real-time seat availability meter, pricing breakdown, and validated ticket booking form.
- **Authentication & Authorization:** Secure registration (`USER` role strictly enforced), login, JWT bearer authentication, and profile lookup (`GET /api/auth/me`).
- **Atomic Ticket Booking:** Server-side `totalAmount` calculation, unique booking reference generation (`EVT-YYYYMMDD-XXXXXXXX`), and race-safe atomic seat decrement inside PostgreSQL transactions.
- **Booking History & Cancellation:** View booking confirmation passes, filter order history (`ALL`, `CONFIRMED`, `CANCELLED`), and cancel eligible bookings via confirmation dialogs that restore seats exactly once.

### Administrator Capabilities
- **Admin Console:** Real-time metrics for total events, seats sold vs. remaining capacity, confirmed bookings, and server-verified revenue.
- **Event Management:** Create, edit (with booked-seat capacity protection), and delete events (safely blocked with `409` if bookings exist).
- **Booking Monitoring:** View all customer reservations across events and perform administrative cancellations.

---

## 2. Technology Stack

- **Backend:** Node.js (`v22`), TypeScript (strict), Express.js, JWT (`jsonwebtoken`), `bcrypt`, Zod, Helmet, CORS, `express-rate-limit`, Morgan
- **Database:** PostgreSQL, Prisma ORM, SQL migrations with database-level `CHECK` constraints
- **Frontend:** React 18, TypeScript (strict), Vite, Tailwind CSS, React Router v6, Axios, React Hook Form, Lucide Icons
- **Testing & Quality:** Jest, Supertest, React Testing Library (`@testing-library/react`), ESLint, Prettier

---

## 3. Architecture

```text
event-ticket-booking/
├── backend/
│   ├── prisma/
│   │   ├── migrations/        # Initial schema + CHECK constraints SQL migrations
│   │   ├── schema.prisma      # User, Event, Booking models, relations & indexes
│   │   └── seed.ts            # Idempotent dev admin & sample events seed
│   ├── src/
│   │   ├── config/            # Zod-validated env, Prisma client, structured logger
│   │   ├── controllers/       # HTTP request/response handlers
│   │   ├── middleware/        # Auth JWT/RBAC, Zod validation, rate limiter, error handler
│   │   ├── repositories/      # Prisma & transactional raw SQL atomic updates
│   │   ├── routes/            # Express route definitions
│   │   ├── services/          # Business rules, serialization & authorization
│   │   ├── types/             # Express Request augmentation
│   │   ├── utils/             # AppError, asyncHandler, apiResponse envelope
│   │   ├── validators/        # Zod request/query/param schemas
│   │   ├── app.ts             # Express app factory
│   │   └── server.ts          # Startup & graceful shutdown
│   └── tests/
│       ├── integration/       # Real PostgreSQL E2E & concurrency race tests
│       └── *.test.ts          # Supertest API & repository transaction unit tests
├── frontend/
│   ├── public/                # Static assets (favicon.svg)
│   ├── src/
│   │   ├── components/        # Navbar, Footer, EventCard, ConfirmDialog, EventForm, ProtectedRoute
│   │   ├── config/            # API base URL config
│   │   ├── context/           # AuthContext, ToastContext
│   │   ├── hooks/             # useAuth, useToast
│   │   ├── layouts/           # MainLayout
│   │   ├── pages/             # Public, User, and Admin pages
│   │   ├── services/          # Axios client + auth/event/booking API services
│   │   ├── types/             # Shared TypeScript interfaces
│   │   └── utils/             # Currency & date formatters
│   └── tests/                 # React Testing Library + Jest UI journey tests
├── docs/
│   ├── api.md                 # Full REST API contract
│   ├── er-diagram.md          # Mermaid database ER diagram & constraints
│   └── test-report.md         # Verified test & audit report
├── prompts/                   # Unedited raw AI session export (.jsonl) & tool details
├── screenshots/               # Captured desktop & mobile UI screenshots
└── docker-compose.yml         # PostgreSQL 16 dev & test containers
```

See [docs/er-diagram.md](docs/er-diagram.md) for the database ER diagram and relational invariants.

---

## 4. Prerequisites

- **Node.js** `>= 20` (verified on `v22.17.0`) and **npm** `>= 10`
- **PostgreSQL** `>= 15` (via Docker Compose or local PostgreSQL installation)

---

## 5. Installation & Environment Setup

1. Install backend and frontend dependencies:
   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   ```

2. Configure environment variables:
   - Copy `backend/.env.example` to `backend/.env` and set `DATABASE_URL`, `JWT_SECRET`, and development seed variables (`SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`).
   - Copy `frontend/.env.example` to `frontend/.env` (`VITE_API_BASE_URL=http://localhost:5000/api`).

   > **Security Note:** Never commit `.env` files or production secrets to Git.

---

## 6. Database Setup, Migrations & Admin Seed

1. Start PostgreSQL (using Docker Compose or your local PostgreSQL instance):
   ```bash
   docker compose up -d postgres
   ```

2. Generate Prisma Client and apply SQL migrations (creates tables, indexes, foreign keys, and `CHECK` constraints ensuring `0 <= available_seats <= total_seats`):
   ```bash
   cd backend
   npx prisma generate
   npx prisma migrate deploy
   ```

3. Seed the development `ADMIN` account and sample events (reads `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` from `backend/.env`):
   ```bash
   npm run prisma:seed
   ```

---

## 7. Running the Application

### Backend API (`http://localhost:5000`)
```bash
cd backend
npm run dev
# Or production build:
npm run build && npm start
```
Health check: `GET http://localhost:5000/api/health`

### Frontend App (`http://localhost:5173`)
```bash
cd frontend
npm run dev
```

---

## 8. Running Automated Tests

```bash
# Backend Unit & Supertest API Suites (47 tests)
cd backend && npm test

# Backend Live PostgreSQL E2E & Concurrency Suite (4 tests; requires running PostgreSQL)
cd backend && npm run test:integration

# Frontend React Testing Library Suite (9 tests)
cd frontend && npm test

# Typecheck, ESLint, Prettier & Production Builds
cd backend && npm run typecheck && npm run lint && npm run format:check && npm run build
cd frontend && npm run typecheck && npm run lint && npm run format:check && npm run build
```

---

## 9. API Documentation

Full endpoint specifications, request/response envelopes, status codes, and validation rules are documented in [docs/api.md](docs/api.md).

| Area | Endpoints |
|---|---|
| Health | `GET /api/health` |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout` |
| Events | `GET /api/events`, `GET /api/events/:id`, `POST /api/events` (ADMIN), `PUT /api/events/:id` (ADMIN), `DELETE /api/events/:id` (ADMIN) |
| Bookings | `POST /api/bookings`, `GET /api/bookings`, `GET /api/bookings/:id`, `PATCH /api/bookings/:id/cancel` |

---

## 10. Test Report & Results

All 60 automated tests and live browser E2E checks passed after final code edits. Full details are in [docs/test-report.md](docs/test-report.md).

| Suite | Suites | Tests | Status | Verified Coverage |
|---|---|---|---|---|
| Backend Unit & Supertest (`npm test`) | 5 passed | 47 passed | **PASS** | Auth, Events, Bookings, Concurrency bursts, Prisma SQL transactions, Health/Error middleware |
| Backend Live PostgreSQL E2E (`npm run test:integration`) | 1 passed | 4 passed | **PASS** | Real PostgreSQL persistence, RBAC, isolation, 15-request concurrent booking race (0 oversell), 5-request concurrent cancel |
| Frontend React Testing Library (`npm test`) | 3 passed | 9 passed | **PASS** | Login/Register validation, Event filtering/search, Booking & cancel dialog flows, Admin route guards |
| **Total** | **9 passed** | **60 passed** | **PASS** | **0 failed, 0 skipped** |

---

## 11. Screenshots

### Home & Event Discovery
![Home Page](screenshots/01-home-page.png)
![Events Listing](screenshots/02-events-listing.png)

### Authentication & Ticket Booking Flow
![Registration Page](screenshots/03-register-page.png)
![Login Page](screenshots/07-login-page.png)
![Event Details & Booking Widget](screenshots/04-event-details.png)
![Booking Confirmation](screenshots/05-booking-confirmation.png)
![My Bookings & Cancellation](screenshots/06-my-bookings.png)

### Admin Console & Management
![Admin Dashboard](screenshots/08-admin-dashboard.png)
![Create Event](screenshots/09-admin-create-event.png)
![Manage Events](screenshots/10-admin-manage-events.png)
![Manage Bookings](screenshots/11-admin-bookings.png)

### Mobile Responsive View
![Mobile Events Listing](screenshots/12-mobile-events.png)

---

## My AI Usage

### AI Tools Used
- **Antigravity (powered by Gemini):** Used as an interactive pair-programming, architecture, TDD, debugging, and documentation assistant throughout the development of this project.
- Complete, unedited raw session logs exported from Antigravity are preserved in [`prompts/`](prompts/).

### How AI Was Used
1. **Architecture & Database Design:** Collaborated with Gemini to structure the monorepo (`backend/`, `frontend/`, `docs/`, `prompts/`, `screenshots/`), normalize the Prisma schema (`User`, `Event`, `Booking`), and design database-level `CHECK` constraints (`0 <= available_seats <= total_seats`).
2. **Test-Driven Development (Red-Green-Refactor):** Used AI to scaffold comprehensive Supertest and React Testing Library test suites first—covering edge cases such as JWT role-escalation prevention, capacity recalculation during event edits, and `Promise.all` concurrent booking/cancellation race conditions—before writing controller, service, and repository implementations.
3. **Concurrency & Transaction Safety:** Designed and verified atomic conditional PostgreSQL updates (`UPDATE "events" SET "available_seats" = "available_seats" - $1 WHERE ... AND "available_seats" >= $1`) inside `prisma.$transaction`, plus real PostgreSQL E2E concurrency tests proving zero overselling under parallel load.
4. **Frontend UI & Live Browser Auditing:** Built the responsive React + Tailwind CSS interface connected to the live backend APIs and used AI-driven Playwright Chrome automation to verify real user/admin journeys and capture screenshots.
5. **Debugging & Fixes:** AI helped identify and fix real issues surfaced during builds and live browser audits, including missing `vite-env.d.ts` type declarations for `import.meta.env`, a missing `/favicon.svg` `<link>` causing a browser `404` on `/favicon.ico`, and ambiguous Testing Library text matchers when toast text overlapped page headings.

### Reflection on AI Impact
Using an AI coding assistant significantly accelerated boilerplate setup, multi-layer TypeScript plumbing, and exhaustive edge-case test generation. The highest-leverage lesson was maintaining strict verification discipline: treating AI-generated code as untrusted until proven by Red-Green-Refactor Jest suites, TypeScript strict compilation, ESLint, live PostgreSQL concurrency runs, and actual browser inspection. Every architectural decision, security boundary (server-side price calculation, user booking isolation, RBAC enforcement), and database invariant was explicitly verified against running systems.
