-- Enforce seat capacity and monetary invariants at the database level
ALTER TABLE "events"
  ADD CONSTRAINT "events_total_seats_positive" CHECK ("total_seats" > 0),
  ADD CONSTRAINT "events_available_seats_non_negative" CHECK ("available_seats" >= 0),
  ADD CONSTRAINT "events_available_seats_within_total" CHECK ("available_seats" <= "total_seats"),
  ADD CONSTRAINT "events_ticket_price_non_negative" CHECK ("ticket_price" >= 0);

ALTER TABLE "bookings"
  ADD CONSTRAINT "bookings_quantity_positive" CHECK ("quantity" > 0),
  ADD CONSTRAINT "bookings_total_amount_non_negative" CHECK ("total_amount" >= 0);
