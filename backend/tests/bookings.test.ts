import jwt from 'jsonwebtoken';
import request from 'supertest';
import { BookingStatus, EventStatus, Prisma, Role } from '@prisma/client';
import { app } from '../src/app';
import { env } from '../src/config/env';
import { bookingRepository } from '../src/repositories/booking.repository';

jest.mock('../src/repositories/booking.repository', () => ({
  bookingRepository: {
    createBookingAtomically: jest.fn(),
    cancelBookingAtomically: jest.fn(),
    findMany: jest.fn(),
    findById: jest.fn(),
  },
}));

const mockedBookingRepo = bookingRepository as jest.Mocked<typeof bookingRepository>;

function signToken(role: Role, userId: string, email = 'user@example.com'): string {
  return jwt.sign({ sub: userId, email, role }, env.JWT_SECRET, { expiresIn: '1h' });
}

describe('Bookings API (/api/bookings)', () => {
  const user1Id = '11111111-1111-4111-8111-111111111111';
  const user2Id = '22222222-2222-4222-8222-222222222222';
  const adminId = '33333333-3333-4333-8333-333333333333';
  const eventId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const bookingId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

  const now = new Date('2026-12-11T12:00:00.000Z');
  const futureDate = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000);

  // Stateful atomic store simulating PostgreSQL row-level locks & CHECK constraints
  interface MockEventState {
    id: string;
    title: string;
    venue: string;
    city: string;
    eventDate: Date;
    totalSeats: number;
    availableSeats: number;
    ticketPrice: Prisma.Decimal;
    status: EventStatus;
  }

  interface MockBookingState {
    id: string;
    userId: string;
    eventId: string;
    quantity: number;
    totalAmount: Prisma.Decimal;
    status: BookingStatus;
    bookingReference: string;
    createdAt: Date;
    updatedAt: Date;
  }

  let eventsDb: Map<string, MockEventState>;
  let bookingsDb: Map<string, MockBookingState>;
  let txLock: Promise<void>;

  function withRowLock<T>(fn: () => Promise<T> | T): Promise<T> {
    const run = txLock.then(fn, fn);
    txLock = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  function hydrateBooking(booking: MockBookingState) {
    const ev = eventsDb.get(booking.eventId)!;
    return {
      ...booking,
      event: {
        id: ev.id,
        title: ev.title,
        venue: ev.venue,
        city: ev.city,
        eventDate: ev.eventDate,
        ticketPrice: ev.ticketPrice,
        status: ev.status,
      },
      user: {
        id: booking.userId,
        name: booking.userId === user1Id ? 'Alice' : 'Bob',
        email: booking.userId === user1Id ? 'alice@example.com' : 'bob@example.com',
        role: booking.userId === adminId ? Role.ADMIN : Role.USER,
      },
    };
  }

  function setupAtomicRepositoryMock(): void {
    mockedBookingRepo.createBookingAtomically.mockImplementation(
      async ({ userId, eventId: targetEventId, quantity, bookingReference }) => {
        return withRowLock(async () => {
          const ev = eventsDb.get(targetEventId);
          if (!ev) {
            return { outcome: 'EVENT_NOT_FOUND' as const };
          }
          if (ev.status !== EventStatus.ACTIVE) {
            return { outcome: 'EVENT_NOT_ACTIVE' as const };
          }
          if (ev.eventDate.getTime() <= Date.now()) {
            return { outcome: 'EVENT_ALREADY_PASSED' as const };
          }
          if (ev.availableSeats < quantity) {
            return {
              outcome: 'INSUFFICIENT_SEATS' as const,
              availableSeats: ev.availableSeats,
            };
          }

          ev.availableSeats -= quantity;
          const totalAmount = new Prisma.Decimal(ev.ticketPrice).mul(quantity);
          const newId = `bbbbbbbb-bbbb-4bbb-8bbb-${String(bookingsDb.size + 1).padStart(12, '0')}`;
          const created: MockBookingState = {
            id: newId,
            userId,
            eventId: targetEventId,
            quantity,
            totalAmount,
            status: BookingStatus.CONFIRMED,
            bookingReference,
            createdAt: now,
            updatedAt: now,
          };
          bookingsDb.set(newId, created);

          return {
            outcome: 'BOOKED' as const,
            booking: hydrateBooking(created),
            remainingSeats: ev.availableSeats,
          };
        });
      },
    );

    mockedBookingRepo.cancelBookingAtomically.mockImplementation(
      async ({ bookingId: targetBookingId, actorUserId, actorRole }) => {
        return withRowLock(async () => {
          const bk = bookingsDb.get(targetBookingId);
          if (!bk) {
            return { outcome: 'BOOKING_NOT_FOUND' as const };
          }
          if (bk.userId !== actorUserId && actorRole !== Role.ADMIN) {
            return { outcome: 'FORBIDDEN' as const };
          }
          if (bk.status === BookingStatus.CANCELLED) {
            return { outcome: 'ALREADY_CANCELLED' as const };
          }

          const ev = eventsDb.get(bk.eventId)!;
          bk.status = BookingStatus.CANCELLED;
          bk.updatedAt = new Date();
          ev.availableSeats += bk.quantity;

          return {
            outcome: 'CANCELLED' as const,
            booking: hydrateBooking(bk),
            restoredSeats: bk.quantity,
            availableSeats: ev.availableSeats,
          };
        });
      },
    );

    mockedBookingRepo.findById.mockImplementation(async (id) => {
      const bk = bookingsDb.get(id);
      return bk ? hydrateBooking(bk) : null;
    });

    mockedBookingRepo.findMany.mockImplementation(async (query) => {
      const all = Array.from(bookingsDb.values()).filter((bk) => {
        if (query.userId && bk.userId !== query.userId) return false;
        if (query.eventId && bk.eventId !== query.eventId) return false;
        if (query.status && bk.status !== query.status) return false;
        return true;
      });
      const skip = (query.page - 1) * query.limit;
      return {
        items: all.slice(skip, skip + query.limit).map(hydrateBooking),
        total: all.length,
      };
    });
  }

  beforeEach(() => {
    jest.clearAllMocks();
    txLock = Promise.resolve();
    eventsDb = new Map([
      [
        eventId,
        {
          id: eventId,
          title: 'Tech Summit 2027',
          venue: 'Moscone West',
          city: 'San Francisco',
          eventDate: futureDate,
          totalSeats: 10,
          availableSeats: 8,
          ticketPrice: new Prisma.Decimal('125.50'),
          status: EventStatus.ACTIVE,
        },
      ],
    ]);
    bookingsDb = new Map([
      [
        bookingId,
        {
          id: bookingId,
          userId: user1Id,
          eventId,
          quantity: 2,
          totalAmount: new Prisma.Decimal('251.00'),
          status: BookingStatus.CONFIRMED,
          bookingReference: 'EVT-20261211-SEED01',
          createdAt: now,
          updatedAt: now,
        },
      ],
    ]);
    setupAtomicRepositoryMock();
  });

  describe('POST /api/bookings', () => {
    it('books tickets successfully, calculates totalAmount on server, and reduces availableSeats', async () => {
      const token = signToken(Role.USER, user1Id, 'alice@example.com');

      const res = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${token}`)
        .send({
          eventId,
          quantity: 3,
          // Attempted client-side tampering must be ignored
          totalAmount: 0.01,
          ticketPrice: 0.01,
          userId: user2Id,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toMatchObject({
        userId: user1Id,
        eventId,
        quantity: 3,
        totalAmount: 376.5,
        status: 'CONFIRMED',
      });
      expect(res.body.data.bookingReference).toMatch(/^EVT-/);
      expect(eventsDb.get(eventId)!.availableSeats).toBe(5);
    });

    it('rejects booking when requested quantity exceeds available seats (409) without modifying DB', async () => {
      const token = signToken(Role.USER, user1Id);

      const res = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${token}`)
        .send({ eventId, quantity: 9 });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.code).toBe('INSUFFICIENT_SEATS');
      expect(eventsDb.get(eventId)!.availableSeats).toBe(8);
      expect(bookingsDb.size).toBe(1);
    });

    it('rejects zero, negative, and fractional quantities with 400', async () => {
      const token = signToken(Role.USER, user1Id);

      for (const badQty of [0, -3, 1.5, 'two']) {
        const res = await request(app)
          .post('/api/bookings')
          .set('Authorization', `Bearer ${token}`)
          .send({ eventId, quantity: badQty });

        expect(res.status).toBe(400);
        expect(res.body.code).toBe('VALIDATION_ERROR');
      }
      expect(eventsDb.get(eventId)!.availableSeats).toBe(8);
    });

    it('rejects booking for a nonexistent event with 404', async () => {
      const token = signToken(Role.USER, user1Id);
      const missingId = '99999999-9999-4999-8999-999999999999';

      const res = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${token}`)
        .send({ eventId: missingId, quantity: 1 });

      expect(res.status).toBe(404);
      expect(res.body.code).toBe('EVENT_NOT_FOUND');
    });

    it('rejects booking for an inactive/cancelled event with 409', async () => {
      const token = signToken(Role.USER, user1Id);
      eventsDb.get(eventId)!.status = EventStatus.CANCELLED;

      const res = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${token}`)
        .send({ eventId, quantity: 1 });

      expect(res.status).toBe(409);
      expect(res.body.code).toBe('EVENT_NOT_ACTIVE');
    });

    it('rejects unauthenticated booking with 401', async () => {
      const res = await request(app).post('/api/bookings').send({ eventId, quantity: 1 });

      expect(res.status).toBe(401);
      expect(eventsDb.get(eventId)!.availableSeats).toBe(8);
    });
  });

  describe('GET /api/bookings & GET /api/bookings/:id (Isolation & Monitoring)', () => {
    it('isolates GET /api/bookings to only the authenticated USER bookings', async () => {
      const user2Token = signToken(Role.USER, user2Id, 'bob@example.com');

      const res = await request(app)
        .get('/api/bookings')
        .set('Authorization', `Bearer ${user2Token}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(0);
    });

    it('forbids USER from viewing another user booking by ID (403)', async () => {
      const user2Token = signToken(Role.USER, user2Id, 'bob@example.com');

      const res = await request(app)
        .get(`/api/bookings/${bookingId}`)
        .set('Authorization', `Bearer ${user2Token}`);

      expect(res.status).toBe(403);
      expect(res.body.code).toBe('FORBIDDEN');
    });

    it('allows booking owner and ADMIN to view booking details and ADMIN to list all bookings', async () => {
      const ownerToken = signToken(Role.USER, user1Id);
      const adminToken = signToken(Role.ADMIN, adminId, 'admin@example.com');

      const ownerRes = await request(app)
        .get(`/api/bookings/${bookingId}`)
        .set('Authorization', `Bearer ${ownerToken}`);
      expect(ownerRes.status).toBe(200);
      expect(ownerRes.body.data.id).toBe(bookingId);

      const adminListRes = await request(app)
        .get('/api/bookings')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminListRes.status).toBe(200);
      expect(adminListRes.body.data).toHaveLength(1);
    });
  });

  describe('PATCH /api/bookings/:id/cancel (Cancellation & Seat Restoration)', () => {
    it('allows booking owner to cancel confirmed booking and restores exact seats', async () => {
      const ownerToken = signToken(Role.USER, user1Id);

      const res = await request(app)
        .patch(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('CANCELLED');
      // Was 8 available before cancelling 2-seat booking -> restored to 10
      expect(eventsDb.get(eventId)!.availableSeats).toBe(10);
    });

    it('rejects duplicate cancellation (409) and never restores seats twice', async () => {
      const ownerToken = signToken(Role.USER, user1Id);

      const first = await request(app)
        .patch(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${ownerToken}`);
      expect(first.status).toBe(200);
      expect(eventsDb.get(eventId)!.availableSeats).toBe(10);

      const second = await request(app)
        .patch(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${ownerToken}`);
      expect(second.status).toBe(409);
      expect(second.body.code).toBe('BOOKING_ALREADY_CANCELLED');
      expect(eventsDb.get(eventId)!.availableSeats).toBe(10);
    });

    it('forbids another regular user from cancelling someone else booking (403)', async () => {
      const otherToken = signToken(Role.USER, user2Id);

      const res = await request(app)
        .patch(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${otherToken}`);

      expect(res.status).toBe(403);
      expect(res.body.code).toBe('FORBIDDEN');
      expect(eventsDb.get(eventId)!.availableSeats).toBe(8);
    });

    it('allows ADMIN to cancel any user booking and restores seats', async () => {
      const adminToken = signToken(Role.ADMIN, adminId);

      const res = await request(app)
        .patch(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('CANCELLED');
      expect(eventsDb.get(eventId)!.availableSeats).toBe(10);
    });
  });

  describe('Concurrency & Oversell Prevention', () => {
    it('prevents overselling when 12 concurrent requests compete for the last 3 seats', async () => {
      eventsDb.get(eventId)!.availableSeats = 3;

      const concurrentRequests = Array.from({ length: 12 }, (_, idx) => {
        const uid = `11111111-1111-4111-8111-${String(idx + 1).padStart(12, '0')}`;
        const token = signToken(Role.USER, uid, `user${idx}@example.com`);
        return request(app)
          .post('/api/bookings')
          .set('Authorization', `Bearer ${token}`)
          .send({ eventId, quantity: 1 });
      });

      const responses = await Promise.all(concurrentRequests);
      const succeeded = responses.filter((r) => r.status === 201);
      const rejected = responses.filter((r) => r.status === 409);

      expect(succeeded).toHaveLength(3);
      expect(rejected).toHaveLength(9);
      expect(eventsDb.get(eventId)!.availableSeats).toBe(0);
      expect(eventsDb.get(eventId)!.availableSeats).toBeGreaterThanOrEqual(0);
    });

    it('prevents overselling when concurrent multi-seat requests exceed remaining capacity', async () => {
      // Only 3 seats left; 5 users concurrently request 2 seats each -> at most 1 can succeed (2 seats), leaving 1
      eventsDb.get(eventId)!.availableSeats = 3;

      const concurrentRequests = Array.from({ length: 5 }, (_, idx) => {
        const uid = `22222222-2222-4222-8222-${String(idx + 1).padStart(12, '0')}`;
        const token = signToken(Role.USER, uid);
        return request(app)
          .post('/api/bookings')
          .set('Authorization', `Bearer ${token}`)
          .send({ eventId, quantity: 2 });
      });

      const responses = await Promise.all(concurrentRequests);
      const succeeded = responses.filter((r) => r.status === 201);
      const rejected = responses.filter((r) => r.status === 409);

      expect(succeeded).toHaveLength(1);
      expect(rejected).toHaveLength(4);
      expect(eventsDb.get(eventId)!.availableSeats).toBe(1);
    });

    it('restores seats exactly once under concurrent cancellation attempts', async () => {
      const ownerToken = signToken(Role.USER, user1Id);

      const cancelBurst = Array.from({ length: 5 }, () =>
        request(app)
          .patch(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${ownerToken}`),
      );

      const responses = await Promise.all(cancelBurst);
      const succeeded = responses.filter((r) => r.status === 200);
      const rejected = responses.filter((r) => r.status === 409);

      expect(succeeded).toHaveLength(1);
      expect(rejected).toHaveLength(4);
      expect(eventsDb.get(eventId)!.availableSeats).toBe(10);
    });
  });
});
