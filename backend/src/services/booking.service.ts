import crypto from 'crypto';
import { BookingStatus, EventStatus, Role } from '@prisma/client';
import { bookingRepository, HydratedBooking } from '../repositories/booking.repository';
import { AuthUser } from '../types/express';
import { AppError } from '../utils/AppError';
import { PaginationMeta } from '../utils/apiResponse';
import { CreateBookingInput, ListBookingsQuery } from '../validators/booking.validator';

export interface SerializedBooking {
  id: string;
  userId: string;
  eventId: string;
  quantity: number;
  totalAmount: number;
  status: BookingStatus;
  bookingReference: string;
  createdAt: Date;
  updatedAt: Date;
  event: {
    id: string;
    title: string;
    venue: string;
    city: string;
    eventDate: Date;
    ticketPrice: number;
    status: EventStatus;
  };
  user: {
    id: string;
    name: string;
    email: string;
    role: Role;
  };
}

function generateBookingReference(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `EVT-${datePart}-${randomPart}`;
}

export function serializeBooking(booking: HydratedBooking): SerializedBooking {
  return {
    id: booking.id,
    userId: booking.userId,
    eventId: booking.eventId,
    quantity: booking.quantity,
    totalAmount: Number(booking.totalAmount),
    status: booking.status,
    bookingReference: booking.bookingReference,
    createdAt: booking.createdAt,
    updatedAt: booking.updatedAt,
    event: {
      id: booking.event.id,
      title: booking.event.title,
      venue: booking.event.venue,
      city: booking.event.city,
      eventDate: booking.event.eventDate,
      ticketPrice: Number(booking.event.ticketPrice),
      status: booking.event.status,
    },
    user: {
      id: booking.user.id,
      name: booking.user.name,
      email: booking.user.email,
      role: booking.user.role,
    },
  };
}

export const bookingService = {
  async createBooking(actor: AuthUser, input: CreateBookingInput): Promise<SerializedBooking> {
    const result = await bookingRepository.createBookingAtomically({
      userId: actor.userId,
      eventId: input.eventId,
      quantity: input.quantity,
      bookingReference: generateBookingReference(),
    });

    switch (result.outcome) {
      case 'BOOKED':
        return serializeBooking(result.booking);
      case 'EVENT_NOT_FOUND':
        throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
      case 'EVENT_NOT_ACTIVE':
        throw new AppError('Event is not active for booking', 409, 'EVENT_NOT_ACTIVE');
      case 'EVENT_ALREADY_PASSED':
        throw new AppError('Cannot book tickets for a past event', 409, 'EVENT_ALREADY_PASSED');
      case 'INSUFFICIENT_SEATS':
        throw new AppError(
          `Insufficient seats available. Only ${result.availableSeats} seat(s) remaining.`,
          409,
          'INSUFFICIENT_SEATS',
        );
    }
  },

  async listBookings(
    actor: AuthUser,
    query: ListBookingsQuery,
  ): Promise<{ bookings: SerializedBooking[]; meta: PaginationMeta }> {
    // Regular USER can only list their own bookings; ADMIN can list all or filter by userId.
    const scopedUserId = actor.role === Role.ADMIN ? query.userId : actor.userId;

    const { items, total } = await bookingRepository.findMany({
      page: query.page,
      limit: query.limit,
      userId: scopedUserId,
      eventId: query.eventId,
      status: query.status,
    });

    const totalPages = Math.max(1, Math.ceil(total / query.limit));

    return {
      bookings: items.map(serializeBooking),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages,
      },
    };
  },

  async getBookingById(actor: AuthUser, bookingId: string): Promise<SerializedBooking> {
    const booking = await bookingRepository.findById(bookingId);
    if (!booking) {
      throw new AppError('Booking not found', 404, 'BOOKING_NOT_FOUND');
    }

    if (booking.userId !== actor.userId && actor.role !== Role.ADMIN) {
      throw new AppError('You do not have permission to access this booking', 403, 'FORBIDDEN');
    }

    return serializeBooking(booking);
  },

  async cancelBooking(actor: AuthUser, bookingId: string): Promise<SerializedBooking> {
    const result = await bookingRepository.cancelBookingAtomically({
      bookingId,
      actorUserId: actor.userId,
      actorRole: actor.role,
    });

    switch (result.outcome) {
      case 'CANCELLED':
        return serializeBooking(result.booking);
      case 'BOOKING_NOT_FOUND':
        throw new AppError('Booking not found', 404, 'BOOKING_NOT_FOUND');
      case 'FORBIDDEN':
        throw new AppError('You do not have permission to cancel this booking', 403, 'FORBIDDEN');
      case 'ALREADY_CANCELLED':
        throw new AppError('Booking has already been cancelled', 409, 'BOOKING_ALREADY_CANCELLED');
    }
  },
};
