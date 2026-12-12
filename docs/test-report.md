# Test Execution & Application Audit Report

**Audit Date:** 2026-12-11  
**Database Engine:** PostgreSQL 19.0 (`localhost:5432`, database `event_ticket_booking`)  
**Backend Runtime:** Node.js `v22.17.0`, Express `4.21.2`, Prisma `6.19.3`  
**Frontend Runtime:** React `18.3.1`, Vite `7.3.8`, Tailwind CSS `3.4.17`

---

## 1. Automated Test Suites Summary

| Layer | Suite Command | Suites | Tests | Status | Scope |
|---|---|---|---|---|---|
| Backend Unit & HTTP (Supertest) | `npm test` | 5 passed | 47 passed | **PASS** | Auth, Events, Bookings, Concurrency, Repository SQL Transactions, Health/Error middleware |
| Backend Live PostgreSQL E2E | `npm run test:integration` | 1 passed | 4 passed | **PASS** | Real PostgreSQL persistence, RBAC, isolation, cancellation, 15-request concurrency race |
| Frontend Unit & UI (RTL) | `npm test` | 3 passed | 9 passed | **PASS** | Login/Register forms, Events search/filtering, Booking & cancellation dialogs, Route guards |
| **Total Automated Tests** | — | **9 passed** | **60 passed** | **PASS** | **0 failed, 0 skipped** |

---

## 2. Static Analysis & Build Verification

- **Backend TypeScript (`npm run typecheck` & `npm run build`):** Passed (0 errors)
- **Backend ESLint (`npm run lint`):** Passed (0 errors/warnings)
- **Backend Prettier (`npm run format:check`):** Passed
- **Frontend TypeScript (`npm run typecheck`):** Passed (0 errors)
- **Frontend ESLint (`npm run lint`):** Passed (0 errors/warnings)
- **Frontend Prettier (`npm run format:check`):** Passed
- **Frontend Production Bundle (`npm run build`):** Passed (`tsc -b && vite build`)

---

## 3. Live End-to-End PostgreSQL & Concurrency Verification

Executed against live PostgreSQL (`tests/integration/postgres.e2e.test.ts`):

1. **Registration & Role Integrity:** Confirmed `POST /api/auth/register` persists hashed credentials in `users`, ignores `role: "ADMIN"` escalation attempts (assigning `USER`), rejects duplicate emails with `409`, and verifies `GET /api/auth/me`.
2. **RBAC Enforcement:** Confirmed `USER` receives `403 FORBIDDEN` on `POST /api/events` while `ADMIN` creates events (`201`) and queries search/filter results.
3. **Booking Isolation & Atomic Cancellation:** Confirmed `totalAmount` is computed server-side from database `ticket_price`, another `USER` is blocked (`403`) from viewing/cancelling someone else's booking, and 5 concurrent `PATCH /api/bookings/:id/cancel` calls result in **1 success (`200`)** and **4 rejections (`409`)**, restoring seats **exactly once**.
4. **Concurrent Oversell Prevention:** Created a 5-seat event and fired **15 concurrent `POST /api/bookings` requests** (`quantity: 1`) via `Promise.all`. Result: **5 succeeded (`201`)**, **10 rejected (`409 INSUFFICIENT_SEATS`)**, `events.available_seats === 0`, and `COUNT(*) FROM bookings WHERE status = 'CONFIRMED' === 5`.

---

## 4. Live Browser Audit & Issues Fixed

Executed headless Google Chrome (via `playwright-core`) against running backend (`http://localhost:5000`) and frontend (`http://localhost:5173`):

- Verified Home page, Events listing + category filtering, Registration -> User Dashboard, Event Details -> Ticket Booking -> Confirmation receipt, My Bookings -> Confirmation Dialog Cancellation, Admin Login -> Admin Dashboard, Create Event -> Manage Events -> Delete Event, Manage Bookings, and Mobile (`390x844`) responsive layout.
- **Issues Discovered & Fixed During Audit:**
  1. `frontend/src/vite-env.d.ts` was missing, causing `tsc -b` to fail on `import.meta.env`. Added `vite/client` type reference and verified `npm run build` passed.
  2. `frontend/index.html` was missing `<link rel="icon" type="image/svg+xml" href="/favicon.svg" />`, triggering a browser `404` for `/favicon.ico`. Added the favicon link and re-ran the full Playwright E2E journey, confirming **0 console errors, 0 page errors, and 0 failed network requests**.
  3. Removed `tsconfig.app.tsbuildinfo` and `tsconfig.node.tsbuildinfo` from Git tracking and ignored `*.tsbuildinfo` in `.gitignore`.
