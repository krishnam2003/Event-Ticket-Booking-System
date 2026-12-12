import { BookingStatus, EventStatus, Prisma, Role } from '@prisma/client';
import { prisma } from '../src/config/database';
import { bookingRepository } from '../src/repositories/booking.repository';

describe('BookingRepository Atomic Transaction Logic', () => {
  const userId = '11111111-1111-4111-8111-111111111111';
  const eventId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const bookingId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const now = new Date();
  const futureDate = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('executes atomic conditional UPDATE inside prisma.$transaction and computes server totalAmount', async () => {
    const txMock = {
      $queryRaw: jest.fn().mockResolvedValueOnce([
        {
          id: eventId,
          ticketPrice: new Prisma.Decimal('80.00'),
          availableSeats: 7,
        },
      ]),
      event: {
        findUnique: jest.fn(),
      },
      booking: {
        create: jest.fn().mockResolvedValueOnce({
          id: bookingId,
          userId,
          eventId,
          quantity: 3,
          totalAmount: new Prisma.Decimal('240.00'),
          status: BookingStatus.CONFIRMED,
          bookingReference: 'EVT-20261211-TEST0001',
          createdAt: now,
          updatedAt: now,
          event: {
            id: eventId,
            title: 'Test Concert',
            venue: 'Arena',
            city: 'NYC',
            eventDate: futureDate,
            ticketPrice: new Prisma.Decimal('80.00'),
            status: EventStatus.ACTIVE,
          },
          user: {
            id: userId,
            name: 'Alice',
            email: 'alice@example.com',
            role: Role.USER,
          },
        }),
      },
    };

    jest
      .spyOn(prisma, '$transaction')
      .mockImplementationOnce(async (cb) => cb(txMock as unknown as Prisma.TransactionClient));

    const result = await bookingRepository.createBookingAtomically({
      userId,
      eventId,
      quantity: 3,
      bookingReference: 'EVT-20261211-TEST0001',
    });

    expect(result.outcome).toBe('BOOKED');
    expect(txMock.$queryRaw).toHaveBeenCalledTimes(1);
    const sqlStrings = (txMock.$queryRaw.mock.calls[0][0] as TemplateStringsArray).join(' ');
    expect(sqlStrings).toContain('UPDATE "events"');
    expect(sqlStrings).toContain('"available_seats" >= ');
    expect(txMock.booking.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          totalAmount: new Prisma.Decimal('240'),
          quantity: 3,
          userId,
          eventId,
        }),
      }),
    );
  });

  it('returns INSUFFICIENT_SEATS when atomic UPDATE affects 0 rows on active future event', async () => {
    const txMock = {
      $queryRaw: jest.fn().mockResolvedValueOnce([]),
      event: {
        findUnique: jest.fn().mockResolvedValueOnce({
          id: eventId,
          status: EventStatus.ACTIVE,
          eventDate: futureDate,
          availableSeats: 2,
        }),
      },
      booking: { create: jest.fn() },
    };

    jest
      .spyOn(prisma, '$transaction')
      .mockImplementationOnce(async (cb) => cb(txMock as unknown as Prisma.TransactionClient));

    const result = await bookingRepository.createBookingAtomically({
      userId,
      eventId,
      quantity: 5,
      bookingReference: 'EVT-20261211-TEST0002',
    });

    expect(result).toEqual({
      outcome: 'INSUFFICIENT_SEATS',
      availableSeats: 2,
    });
    expect(txMock.booking.create).not.toHaveBeenCalled();
  });

  it('executes atomic status transition and seat restoration inside cancelBookingAtomically', async () => {
    const txMock = {
      booking: {
        findUnique: jest.fn().mockResolvedValueOnce({
          id: bookingId,
          userId,
          eventId,
          quantity: 3,
          status: BookingStatus.CONFIRMED,
        }),
        findUniqueOrThrow: jest.fn().mockResolvedValueOnce({
          id: bookingId,
          userId,
          eventId,
          quantity: 3,
          totalAmount: new Prisma.Decimal('240.00'),
          status: BookingStatus.CANCELLED,
          bookingReference: 'EVT-20261211-TEST0001',
          createdAt: now,
          updatedAt: now,
          event: {
            id: eventId,
            title: 'Test Concert',
            venue: 'Arena',
            city: 'NYC',
            eventDate: futureDate,
            ticketPrice: new Prisma.Decimal('80.00'),
            status: EventStatus.ACTIVE,
          },
          user: {
            id: userId,
            name: 'Alice',
            email: 'alice@example.com',
            role: Role.USER,
          },
        }),
      },
      $executeRaw: jest.fn().mockResolvedValueOnce(1),
      $queryRaw: jest.fn().mockResolvedValueOnce([{ availableSeats: 10 }]),
    };

    jest
      .spyOn(prisma, '$transaction')
      .mockImplementationOnce(async (cb) => cb(txMock as unknown as Prisma.TransactionClient));

    const result = await bookingRepository.cancelBookingAtomically({
      bookingId,
      actorUserId: userId,
      actorRole: Role.USER,
    });

    expect(result.outcome).toBe('CANCELLED');
    expect(txMock.$executeRaw).toHaveBeenCalledTimes(1);
    const cancelSql = (txMock.$executeRaw.mock.calls[0][0] as TemplateStringsArray).join(' ');
    expect(cancelSql).toContain('UPDATE "bookings"');
    expect(cancelSql).toContain('"status" = \'CONFIRMED\'');

    const restoreSql = (txMock.$queryRaw.mock.calls[0][0] as TemplateStringsArray).join(' ');
    expect(restoreSql).toContain('"available_seats" = "available_seats" + ');
    expect(restoreSql).toContain('<= "total_seats"');
  });
});
