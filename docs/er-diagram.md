# Database Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : places
    EVENTS ||--o{ BOOKINGS : receives

    USERS {
        uuid id PK
        varchar(120) name
        varchar(255) email UK
        varchar(255) password_hash
        Role role "USER | ADMIN"
        timestamp created_at
        timestamp updated_at
    }

    EVENTS {
        uuid id PK
        varchar(200) title
        text description
        varchar(80) category
        varchar(200) venue
        varchar(120) city
        timestamp event_date
        int total_seats
        int available_seats
        decimal(10,2) ticket_price
        varchar(500) image_url
        EventStatus status "ACTIVE | CANCELLED | COMPLETED"
        timestamp created_at
        timestamp updated_at
    }

    BOOKINGS {
        uuid id PK
        uuid user_id FK
        uuid event_id FK
        int quantity
        decimal(10,2) total_amount
        BookingStatus status "CONFIRMED | CANCELLED"
        varchar(40) booking_reference UK
        timestamp created_at
        timestamp updated_at
    }
```

## Relational Constraints & Invariants

1. **Unique Constraints:**
   - `users.email` is unique.
   - `bookings.booking_reference` is unique.
2. **Foreign Keys:**
   - `bookings.user_id` -> `users.id` (`ON DELETE RESTRICT`)
   - `bookings.event_id` -> `events.id` (`ON DELETE RESTRICT`)
3. **Database-Level CHECK Constraints:**
   - `events.total_seats > 0`
   - `events.available_seats >= 0`
   - `events.available_seats <= events.total_seats`
   - `events.ticket_price >= 0`
   - `bookings.quantity > 0`
   - `bookings.total_amount >= 0`
4. **Indexes:**
   - `users(role)`
   - `events(status, event_date)`
   - `events(category, status)`
   - `events(city)`
   - `bookings(user_id, created_at)`
   - `bookings(event_id, status)`
   - `bookings(status)`
