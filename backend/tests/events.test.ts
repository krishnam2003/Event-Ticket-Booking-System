import jwt from 'jsonwebtoken';
import request from 'supertest';
import { EventStatus, Prisma, Role } from '@prisma/client';
import { app } from '../src/app';
import { env } from '../src/config/env';
import { eventRepository } from '../src/repositories/event.repository';

jest.mock('../src/repositories/event.repository', () => ({
  eventRepository: {
    findMany: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    countBookingsForEvent: jest.fn(),
  },
}));

const mockedEventRepo = eventRepository as jest.Mocked<typeof eventRepository>;

function signTestToken(role: Role, userId = '11111111-1111-4111-8111-111111111111'): string {
  return jwt.sign(
    { sub: userId, email: `${role.toLowerCase()}@example.com`, role },
    env.JWT_SECRET,
    {
      expiresIn: '1h',
    },
  );
}

describe('Events API (/api/events)', () => {
  const validEventId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const futureDate = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000);
  const now = new Date('2026-12-11T10:00:00.000Z');

  const sampleEvent = {
    id: validEventId,
    title: 'Global Tech Summit',
    description: 'Annual software engineering and AI architecture conference.',
    category: 'Technology',
    venue: 'Moscone Center',
    city: 'San Francisco',
    eventDate: futureDate,
    totalSeats: 200,
    availableSeats: 150,
    ticketPrice: new Prisma.Decimal('149.50'),
    imageUrl: 'https://example.com/tech.jpg',
    status: EventStatus.ACTIVE,
    createdAt: now,
    updatedAt: now,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/events', () => {
    it('lists events with pagination, search, category filtering, and sorting', async () => {
      mockedEventRepo.findMany.mockResolvedValueOnce({
        items: [sampleEvent],
        total: 1,
      });

      const res = await request(app).get(
        '/api/events?page=1&limit=10&search=Tech&category=Technology&sortBy=eventDate&sortOrder=asc',
      );

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0]).toMatchObject({
        id: validEventId,
        title: 'Global Tech Summit',
        ticketPrice: 149.5,
      });
      expect(res.body.meta).toEqual({
        page: 1,
        limit: 10,
        total: 1,
        totalPages: 1,
      });
      expect(mockedEventRepo.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          page: 1,
          limit: 10,
          search: 'Tech',
          category: 'Technology',
          sortBy: 'eventDate',
          sortOrder: 'asc',
        }),
      );
    });
  });

  describe('GET /api/events/:id', () => {
    it('returns event details for a valid ID', async () => {
      mockedEventRepo.findById.mockResolvedValueOnce(sampleEvent);

      const res = await request(app).get(`/api/events/${validEventId}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe(validEventId);
      expect(res.body.data.ticketPrice).toBe(149.5);
    });

    it('returns 400 for an invalid UUID format', async () => {
      const res = await request(app).get('/api/events/not-a-valid-uuid');

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.code).toBe('VALIDATION_ERROR');
    });

    it('returns 404 when event does not exist', async () => {
      mockedEventRepo.findById.mockResolvedValueOnce(null);

      const res = await request(app).get(`/api/events/${validEventId}`);

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
      expect(res.body.code).toBe('EVENT_NOT_FOUND');
    });
  });

  describe('POST /api/events', () => {
    const newEventPayload = {
      title: 'Jazz Night Live',
      description: 'Live jazz quartet performance in downtown concert hall.',
      category: 'Music',
      venue: 'Blue Note Hall',
      city: 'New York',
      eventDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      totalSeats: 100,
      ticketPrice: 75.0,
      imageUrl: 'https://example.com/jazz.jpg',
    };

    it('allows ADMIN to create an event and initializes availableSeats to totalSeats', async () => {
      const adminToken = signTestToken(Role.ADMIN);
      mockedEventRepo.create.mockResolvedValueOnce({
        ...sampleEvent,
        ...newEventPayload,
        eventDate: new Date(newEventPayload.eventDate),
        availableSeats: 100,
        ticketPrice: new Prisma.Decimal('75.00'),
      });

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(newEventPayload);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.availableSeats).toBe(100);
      expect(mockedEventRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Jazz Night Live',
          totalSeats: 100,
          availableSeats: 100,
        }),
      );
    });

    it('forbids regular USER from creating an event with 403', async () => {
      const userToken = signTestToken(Role.USER);

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send(newEventPayload);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.code).toBe('FORBIDDEN');
      expect(mockedEventRepo.create).not.toHaveBeenCalled();
    });

    it('rejects unauthenticated event creation with 401', async () => {
      const res = await request(app).post('/api/events').send(newEventPayload);

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('rejects invalid event payload with 400', async () => {
      const adminToken = signTestToken(Role.ADMIN);

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...newEventPayload, totalSeats: -5, ticketPrice: -10 });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('PUT /api/events/:id', () => {
    it('allows ADMIN to update event and adjusts availableSeats proportionally', async () => {
      const adminToken = signTestToken(Role.ADMIN);
      // 200 total, 150 available => 50 seats already booked
      mockedEventRepo.findById.mockResolvedValueOnce(sampleEvent);
      mockedEventRepo.update.mockResolvedValueOnce({
        ...sampleEvent,
        title: 'Global Tech Summit Updated',
        totalSeats: 250,
        availableSeats: 200,
      });

      const res = await request(app)
        .put(`/api/events/${validEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Global Tech Summit Updated',
          totalSeats: 250,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.availableSeats).toBe(200);
      expect(mockedEventRepo.update).toHaveBeenCalledWith(
        validEventId,
        expect.objectContaining({
          title: 'Global Tech Summit Updated',
          totalSeats: 250,
          availableSeats: 200,
        }),
      );
    });

    it('prevents reducing totalSeats below already booked seat count', async () => {
      const adminToken = signTestToken(Role.ADMIN);
      // 50 seats already booked (200 - 150)
      mockedEventRepo.findById.mockResolvedValueOnce(sampleEvent);

      const res = await request(app)
        .put(`/api/events/${validEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ totalSeats: 30 });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.code).toBe('INVALID_SEAT_CAPACITY');
      expect(mockedEventRepo.update).not.toHaveBeenCalled();
    });

    it('forbids regular USER from updating an event with 403', async () => {
      const userToken = signTestToken(Role.USER);

      const res = await request(app)
        .put(`/api/events/${validEventId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ title: 'Unauthorized Edit' });

      expect(res.status).toBe(403);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('allows ADMIN to delete an event with no bookings', async () => {
      const adminToken = signTestToken(Role.ADMIN);
      mockedEventRepo.findById.mockResolvedValueOnce(sampleEvent);
      mockedEventRepo.countBookingsForEvent.mockResolvedValueOnce(0);
      mockedEventRepo.delete.mockResolvedValueOnce(sampleEvent);

      const res = await request(app)
        .delete(`/api/events/${validEventId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(mockedEventRepo.delete).toHaveBeenCalledWith(validEventId);
    });

    it('prevents deleting an event that already has bookings', async () => {
      const adminToken = signTestToken(Role.ADMIN);
      mockedEventRepo.findById.mockResolvedValueOnce(sampleEvent);
      mockedEventRepo.countBookingsForEvent.mockResolvedValueOnce(3);

      const res = await request(app)
        .delete(`/api/events/${validEventId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.code).toBe('EVENT_HAS_BOOKINGS');
      expect(mockedEventRepo.delete).not.toHaveBeenCalled();
    });

    it('forbids regular USER from deleting an event with 403', async () => {
      const userToken = signTestToken(Role.USER);

      const res = await request(app)
        .delete(`/api/events/${validEventId}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(403);
    });
  });
});
