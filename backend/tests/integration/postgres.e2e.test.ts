import bcrypt from 'bcrypt';
import request from 'supertest';
import { Role } from '@prisma/client';
import { app } from '../../src/app';
import { prisma } from '../../src/config/database';

describe('Real PostgreSQL End-to-End & Concurrency Integration Tests', () => {
  const createdUserIds: string[] = [];
  const createdEventIds: string[] = [];
  const createdBookingIds: string[] = [];

  let userToken = '';
  let otherUserToken = '';
  let adminToken = '';
  let testEventId = '';

  const uniqueSuffix = Date.now();

  beforeAll(async () => {
    await prisma.$connect();

    // Ensure an ADMIN user exists directly in PostgreSQL for integration testing
    const adminEmail = `e2e-admin-${uniqueSuffix}@eventpulse.local`;
    const adminHash = await bcrypt.hash('AdminTest123!', 10);
    const admin = await prisma.user.create({
      data: {
        name: 'E2E Admin',
        email: adminEmail,
        passwordHash: adminHash,
        role: Role.ADMIN,
      },
    });
    createdUserIds.push(admin.id);

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: adminEmail,
      password: 'AdminTest123!',
    });
    expect(adminLogin.status).toBe(200);
    adminToken = adminLogin.body.data.token as string;
  });

  afterAll(async () => {
    if (createdBookingIds.length > 0) {
      await prisma.booking.deleteMany({ where: { id: { in: createdBookingIds } } });
    }
    if (createdEventIds.length > 0) {
      await prisma.booking.deleteMany({ where: { eventId: { in: createdEventIds } } });
      await prisma.event.deleteMany({ where: { id: { in: createdEventIds } } });
    }
    if (createdUserIds.length > 0) {
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
    await prisma.$disconnect();
  });

  it('registers users in PostgreSQL, ignores ADMIN escalation, and logs in', async () => {
    const email1 = `e2e-user1-${uniqueSuffix}@example.com`;
    const email2 = `e2e-user2-${uniqueSuffix}@example.com`;

    const reg1 = await request(app).post('/api/auth/register').send({
      name: 'E2E User One',
      email: email1,
      password: 'UserPass123!',
      role: 'ADMIN',
    });
    expect(reg1.status).toBe(201);
    expect(reg1.body.data.user.role).toBe('USER');
    expect(reg1.body.data.user.passwordHash).toBeUndefined();
    createdUserIds.push(reg1.body.data.user.id as string);
    userToken = reg1.body.data.token as string;

    const reg2 = await request(app).post('/api/auth/register').send({
      name: 'E2E User Two',
      email: email2,
      password: 'UserPass123!',
    });
    expect(reg2.status).toBe(201);
    createdUserIds.push(reg2.body.data.user.id as string);
    otherUserToken = reg2.body.data.token as string;

    const dup = await request(app).post('/api/auth/register').send({
      name: 'Dup User',
      email: email1,
      password: 'UserPass123!',
    });
    expect(dup.status).toBe(409);

    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${userToken}`);
    expect(me.status).toBe(200);
    expect(me.body.data.user.email).toBe(email1);
  });

  it('enforces USER vs ADMIN permissions and manages events in PostgreSQL', async () => {
    const payload = {
      title: `Postgres E2E Concert ${uniqueSuffix}`,
      description: 'Live PostgreSQL integration test concert with real atomic transactions.',
      category: 'Music',
      venue: 'Symphony Hall',
      city: 'Boston',
      eventDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      totalSeats: 10,
      ticketPrice: 55.5,
    };

    const forbidden = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send(payload);
    expect(forbidden.status).toBe(403);

    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);
    expect(created.status).toBe(201);
    testEventId = created.body.data.id as string;
    createdEventIds.push(testEventId);
    expect(created.body.data.availableSeats).toBe(10);

    const search = await request(app).get(`/api/events?search=${uniqueSuffix}&category=Music`);
    expect(search.status).toBe(200);
    expect(search.body.data.some((e: { id: string }) => e.id === testEventId)).toBe(true);
  });

  it('books tickets, enforces isolation, cancels atomically, and restores seats in PostgreSQL', async () => {
    const bookRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        eventId: testEventId,
        quantity: 3,
        totalAmount: 1, // ignored
      });
    expect(bookRes.status).toBe(201);
    expect(bookRes.body.data.totalAmount).toBe(166.5);
    const bookingId = bookRes.body.data.id as string;
    createdBookingIds.push(bookingId);

    const eventAfterBook = await prisma.event.findUniqueOrThrow({ where: { id: testEventId } });
    expect(eventAfterBook.availableSeats).toBe(7);

    // Other user cannot view or cancel this booking
    const otherView = await request(app)
      .get(`/api/bookings/${bookingId}`)
      .set('Authorization', `Bearer ${otherUserToken}`);
    expect(otherView.status).toBe(403);

    const otherCancel = await request(app)
      .patch(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${otherUserToken}`);
    expect(otherCancel.status).toBe(403);

    // Concurrent cancellation attempts on the same booking -> only 1 succeeds, seats restored once
    const cancelResponses = await Promise.all(
      Array.from({ length: 5 }, () =>
        request(app)
          .patch(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${userToken}`),
      ),
    );
    expect(cancelResponses.filter((r) => r.status === 200)).toHaveLength(1);
    expect(cancelResponses.filter((r) => r.status === 409)).toHaveLength(4);

    const eventAfterCancel = await prisma.event.findUniqueOrThrow({ where: { id: testEventId } });
    expect(eventAfterCancel.availableSeats).toBe(10);
  });

  it('prevents overselling in real PostgreSQL under 15 concurrent requests for 5 last seats', async () => {
    const raceEventRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: `Concurrency Race Event ${uniqueSuffix}`,
        description: 'Testing PostgreSQL row-level atomic updates under concurrent bursts.',
        category: 'Technology',
        venue: 'Grand Hall',
        city: 'Chicago',
        eventDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString(),
        totalSeats: 5,
        ticketPrice: 99.0,
      });
    expect(raceEventRes.status).toBe(201);
    const raceEventId = raceEventRes.body.data.id as string;
    createdEventIds.push(raceEventId);

    const burst = Array.from({ length: 15 }, (_, idx) => {
      const token = idx % 2 === 0 ? userToken : otherUserToken;
      return request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${token}`)
        .send({ eventId: raceEventId, quantity: 1 });
    });

    const responses = await Promise.all(burst);
    const successes = responses.filter((r) => r.status === 201);
    const rejections = responses.filter((r) => r.status === 409);

    for (const r of successes) {
      createdBookingIds.push(r.body.data.id as string);
    }

    expect(successes).toHaveLength(5);
    expect(rejections).toHaveLength(10);

    const dbEvent = await prisma.event.findUniqueOrThrow({ where: { id: raceEventId } });
    expect(dbEvent.availableSeats).toBe(0);

    const confirmedCount = await prisma.booking.count({
      where: { eventId: raceEventId, status: 'CONFIRMED' },
    });
    expect(confirmedCount).toBe(5);
  });
});
