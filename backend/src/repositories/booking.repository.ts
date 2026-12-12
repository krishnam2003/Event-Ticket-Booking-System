import { BookingStatus, EventStatus, Prisma, Role } from '@prisma/client';
import { prisma } from '../config/database';

export const bookingInclude = {
  event: {
    select: {
      id: true,
      title: true,
      venue: true,
      city: true,
      eventDate: true,
      ticketPrice: true,
      status: true,
    },
  },
  user: {
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
    },
  },
} satisfies Prisma.BookingInclude;

export type HydratedBooking = Prisma.BookingGetPayload<{
  include: typeof bookingInclude;
}>;

export interface CreateAtomicBookingParams {
  userId: string;
  eventId: string;
  quantity: number;
  bookingReference: string;
}

export type CreateAtomicBookingResult =
  | { outcome: 'BOOKED'; booking: HydratedBooking; remainingSeats: number }
  | { outcome: 'EVENT_NOT_FOUND' }
  | { outcome: 'EVENT_NOT_ACTIVE' }
  | { outcome: 'EVENT_ALREADY_PASSED' }
  | { outcome: 'INSUFFICIENT_SEATS'; availableSeats: number };

export interface CancelAtomicBookingParams {
  bookingId: string;
  actorUserId: string;
  actorRole: Role;
}

export type CancelAtomicBookingResult =
  | {
      outcome: 'CANCELLED';
      booking: HydratedBooking;
      restoredSeats: number;
      availableSeats: number;
    }
  | { outcome: 'BOOKING_NOT_FOUND' }
  | { outcome: 'FORBIDDEN' }
  | { outcome: 'ALREADY_CANCELLED' };

export interface BookingFilterQuery {
  page: number;
  limit: number;
  userId?: string;
  eventId?: string;
  status?: BookingStatus;
}

interface DecrementedEventRow {
  id: string;
  ticketPrice: Prisma.Decimal;
  availableSeats: number;
}

interface RestoredEventRow {
  availableSeats: number;
}

export const bookingRepository = {
  async createBookingAtomically(
    params: CreateAtomicBookingParams,
  ): Promise<CreateAtomicBookingResult> {
    return prisma.$transaction(async (tx) => {
      const updatedEvents = await tx.$queryRaw<DecrementedEventRow[]>`
        UPDATE "events"
        SET "available_seats" = "available_seats" - ${params.quantity},
            "updated_at" = NOW()
        WHERE "id" = ${params.eventId}::uuid
          AND "status" = 'ACTIVE'
          AND "event_date" > NOW()
          AND "available_seats" >= ${params.quantity}
        RETURNING "id", "ticket_price" AS "ticketPrice", "available_seats" AS "availableSeats"
      `;

      if (updatedEvents.length === 0) {
        const existingEvent = await tx.event.findUnique({
          where: { id: params.eventId },
          select: { id: true, status: true, eventDate: true, availableSeats: true },
        });

        if (!existingEvent) {
          return { outcome: 'EVENT_NOT_FOUND' };
        }
        if (existingEvent.status !== EventStatus.ACTIVE) {
          return { outcome: 'EVENT_NOT_ACTIVE' };
        }
        if (existingEvent.eventDate.getTime() <= Date.now()) {
          return { outcome: 'EVENT_ALREADY_PASSED' };
        }
        return {
          outcome: 'INSUFFICIENT_SEATS',
          availableSeats: existingEvent.availableSeats,
        };
      }

      const decremented = updatedEvents[0];
      const totalAmount = new Prisma.Decimal(decremented.ticketPrice).mul(params.quantity);

      const booking = await tx.booking.create({
        data: {
          userId: params.userId,
          eventId: params.eventId,
          quantity: params.quantity,
          totalAmount,
          status: BookingStatus.CONFIRMED,
          bookingReference: params.bookingReference,
        },
        include: bookingInclude,
      });

      return {
        outcome: 'BOOKED',
        booking,
        remainingSeats: decremented.availableSeats,
      };
    });
  },

  async cancelBookingAtomically(
    params: CancelAtomicBookingParams,
  ): Promise<CancelAtomicBookingResult> {
    return prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: params.bookingId },
        select: { id: true, userId: true, eventId: true, quantity: true, status: true },
      });

      if (!booking) {
        return { outcome: 'BOOKING_NOT_FOUND' };
      }

      if (booking.userId !== params.actorUserId && params.actorRole !== Role.ADMIN) {
        return { outcome: 'FORBIDDEN' };
      }

      if (booking.status === BookingStatus.CANCELLED) {
        return { outcome: 'ALREADY_CANCELLED' };
      }

      const cancelledCount = await tx.$executeRaw`
        UPDATE "bookings"
        SET "status" = 'CANCELLED',
            "updated_at" = NOW()
        WHERE "id" = ${params.bookingId}::uuid
          AND "status" = 'CONFIRMED'
      `;

      if (cancelledCount === 0) {
        return { outcome: 'ALREADY_CANCELLED' };
      }

      const restoredEvents = await tx.$queryRaw<RestoredEventRow[]>`
        UPDATE "events"
        SET "available_seats" = "available_seats" + ${booking.quantity},
            "updated_at" = NOW()
        WHERE "id" = ${booking.eventId}::uuid
          AND "available_seats" + ${booking.quantity} <= "total_seats"
        RETURNING "available_seats" AS "availableSeats"
      `;

      if (restoredEvents.length === 0) {
        throw new Error('Seat restoration invariant check failed');
      }

      const updatedBooking = await tx.booking.findUniqueOrThrow({
        where: { id: params.bookingId },
        include: bookingInclude,
      });

      return {
        outcome: 'CANCELLED',
        booking: updatedBooking,
        restoredSeats: booking.quantity,
        availableSeats: restoredEvents[0].availableSeats,
      };
    });
  },

  async findMany(query: BookingFilterQuery): Promise<{ items: HydratedBooking[]; total: number }> {
    const where: Prisma.BookingWhereInput = {};

    if (query.userId) {
      where.userId = query.userId;
    }
    if (query.eventId) {
      where.eventId = query.eventId;
    }
    if (query.status) {
      where.status = query.status;
    }

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await prisma.$transaction([
      prisma.booking.findMany({
        where,
        include: bookingInclude,
        orderBy: { createdAt: 'desc' },
        skip,
        take: query.limit,
      }),
      prisma.booking.count({ where }),
    ]);

    return { items, total };
  },

  async findById(id: string): Promise<HydratedBooking | null> {
    return prisma.booking.findUnique({
      where: { id },
      include: bookingInclude,
    });
  },
};
