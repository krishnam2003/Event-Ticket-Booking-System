import { Event, Prisma } from '@prisma/client';
import { eventRepository } from '../repositories/event.repository';
import { AppError } from '../utils/AppError';
import { PaginationMeta } from '../utils/apiResponse';
import { CreateEventInput, ListEventsQuery, UpdateEventInput } from '../validators/event.validator';

export interface SerializedEvent {
  id: string;
  title: string;
  description: string;
  category: string;
  venue: string;
  city: string;
  eventDate: Date;
  totalSeats: number;
  availableSeats: number;
  ticketPrice: number;
  imageUrl: string | null;
  status: Event['status'];
  createdAt: Date;
  updatedAt: Date;
}

export function serializeEvent(event: Event): SerializedEvent {
  return {
    id: event.id,
    title: event.title,
    description: event.description,
    category: event.category,
    venue: event.venue,
    city: event.city,
    eventDate: event.eventDate,
    totalSeats: event.totalSeats,
    availableSeats: event.availableSeats,
    ticketPrice: Number(event.ticketPrice),
    imageUrl: event.imageUrl,
    status: event.status,
    createdAt: event.createdAt,
    updatedAt: event.updatedAt,
  };
}

export const eventService = {
  async listEvents(
    query: ListEventsQuery,
  ): Promise<{ events: SerializedEvent[]; meta: PaginationMeta }> {
    const { items, total } = await eventRepository.findMany(query);
    const totalPages = Math.max(1, Math.ceil(total / query.limit));

    return {
      events: items.map(serializeEvent),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages,
      },
    };
  },

  async getEventById(id: string): Promise<SerializedEvent> {
    const event = await eventRepository.findById(id);
    if (!event) {
      throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
    }
    return serializeEvent(event);
  },

  async createEvent(input: CreateEventInput): Promise<SerializedEvent> {
    const created = await eventRepository.create({
      title: input.title,
      description: input.description,
      category: input.category,
      venue: input.venue,
      city: input.city,
      eventDate: input.eventDate,
      totalSeats: input.totalSeats,
      availableSeats: input.totalSeats,
      ticketPrice: new Prisma.Decimal(input.ticketPrice.toFixed(2)),
      imageUrl: input.imageUrl ?? null,
      status: input.status,
    });

    return serializeEvent(created);
  },

  async updateEvent(id: string, input: UpdateEventInput): Promise<SerializedEvent> {
    const existing = await eventRepository.findById(id);
    if (!existing) {
      throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
    }

    let nextAvailableSeats: number | undefined;
    if (input.totalSeats !== undefined) {
      const bookedSeats = existing.totalSeats - existing.availableSeats;
      if (input.totalSeats < bookedSeats) {
        throw new AppError(
          `Total seats (${input.totalSeats}) cannot be less than already booked seats (${bookedSeats})`,
          400,
          'INVALID_SEAT_CAPACITY',
        );
      }
      nextAvailableSeats = input.totalSeats - bookedSeats;
    }

    const updated = await eventRepository.update(id, {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.venue !== undefined ? { venue: input.venue } : {}),
      ...(input.city !== undefined ? { city: input.city } : {}),
      ...(input.eventDate !== undefined ? { eventDate: input.eventDate } : {}),
      ...(input.totalSeats !== undefined ? { totalSeats: input.totalSeats } : {}),
      ...(nextAvailableSeats !== undefined ? { availableSeats: nextAvailableSeats } : {}),
      ...(input.ticketPrice !== undefined
        ? { ticketPrice: new Prisma.Decimal(input.ticketPrice.toFixed(2)) }
        : {}),
      ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
    });

    return serializeEvent(updated);
  },

  async deleteEvent(id: string): Promise<void> {
    const existing = await eventRepository.findById(id);
    if (!existing) {
      throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
    }

    const bookingCount = await eventRepository.countBookingsForEvent(id);
    if (bookingCount > 0) {
      throw new AppError(
        'Cannot delete an event with existing bookings. Cancel the event instead.',
        409,
        'EVENT_HAS_BOOKINGS',
      );
    }

    await eventRepository.delete(id);
  },
};
