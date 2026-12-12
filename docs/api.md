# REST API Documentation

Base URL: `http://localhost:5000/api`

All responses follow a consistent JSON envelope:
- Success: `{ "success": true, "message": "...", "data": ..., "meta"?: { "page", "limit", "total", "totalPages" } }`
- Error: `{ "success": false, "code": "ERROR_CODE", "message": "...", "errors"?: [{ "field", "message" }] }`

---

## Health

### `GET /api/health`
Checks Express API and PostgreSQL database connectivity.
- **200 OK:** `{ success: true, message: "Service is healthy", data: { status: "ok", database: "connected", timestamp } }`
- **503 Service Unavailable:** Database unreachable.

---

## Authentication

### `POST /api/auth/register`
Registers a new user account (always assigned `USER` role regardless of payload).
- **Body:** `{ "name": string, "email": string, "password": string }` (min 8 chars, upper + lower + number)
- **201 Created:** `{ user, token }` (`passwordHash` never returned)
- **400 Bad Request:** Validation errors
- **409 Conflict:** Duplicate email (`EMAIL_EXISTS`)

### `POST /api/auth/login`
Authenticates an existing user and returns a JWT access token.
- **Body:** `{ "email": string, "password": string }`
- **200 OK:** `{ user, token }`
- **401 Unauthorized:** `INVALID_CREDENTIALS`

### `GET /api/auth/me`
Returns the authenticated user's profile (`Authorization: Bearer <token>` required).
- **200 OK:** `{ user }`
- **401 Unauthorized:** Missing/invalid/expired token

### `POST /api/auth/logout`
Authenticated logout acknowledgement (`Authorization: Bearer <token>` required). Client discards stored JWT.

---

## Events

### `GET /api/events`
Lists events with pagination, search, filtering, and sorting.
- **Query Params:** `page` (1), `limit` (12, max 100), `search`, `category`, `city`, `status` (`ACTIVE|CANCELLED|COMPLETED`), `sortBy` (`eventDate|ticketPrice|createdAt|availableSeats`), `sortOrder` (`asc|desc`)
- **200 OK:** Array of events + `meta` pagination object.

### `GET /api/events/:id`
Returns a single event by UUID.
- **200 OK:** Event object
- **400 Bad Request:** Invalid UUID
- **404 Not Found:** `EVENT_NOT_FOUND`

### `POST /api/events` *(ADMIN only)*
Creates an event and initializes `availableSeats = totalSeats`.
- **201 Created:** Created event
- **401 / 403:** Unauthenticated / non-admin forbidden

### `PUT /api/events/:id` *(ADMIN only)*
Updates event details. When `totalSeats` changes, preserves booked seat count and rejects values smaller than already booked seats (`400 INVALID_SEAT_CAPACITY`).

### `DELETE /api/events/:id` *(ADMIN only)*
Deletes an event if no bookings exist; returns `409 EVENT_HAS_BOOKINGS` otherwise.

---

## Bookings *(Authenticated)*

### `POST /api/bookings`
Atomically reserves tickets inside a PostgreSQL transaction.
- **Body:** `{ "eventId": uuid, "quantity": positive integer }`
- Server computes `totalAmount` from DB `ticketPrice` and binds `userId` from verified JWT.
- **201 Created:** Confirmed booking with `bookingReference`, `event`, and `user` summary
- **404 Not Found:** `EVENT_NOT_FOUND`
- **409 Conflict:** `INSUFFICIENT_SEATS`, `EVENT_NOT_ACTIVE`, or `EVENT_ALREADY_PASSED`

### `GET /api/bookings`
Lists bookings (`USER` sees only own bookings; `ADMIN` sees all and may filter by `userId`, `eventId`, `status`).

### `GET /api/bookings/:id`
Returns booking details (owner or `ADMIN` only; `403 FORBIDDEN` otherwise).

### `PATCH /api/bookings/:id/cancel`
Atomically cancels a `CONFIRMED` booking (owner or `ADMIN` only) and restores `quantity` seats to `events.available_seats` exactly once.
- **200 OK:** Updated booking with `status: "CANCELLED"`
- **403 Forbidden:** Not owner or admin
- **409 Conflict:** `BOOKING_ALREADY_CANCELLED`
