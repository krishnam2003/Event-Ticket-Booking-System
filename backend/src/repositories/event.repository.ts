import { Event, EventStatus, Prisma } from '@prisma/client';
import { prisma } from '../config/database';
import { ListEventsQuery } from '../validators/event.validator';

export interface CreateEventRecord {
  title: string;
  description: string;
  category: string;
  venue: string;
  city: string;
  eventDate: Date;
  totalSeats: number;
  availableSeats: number;
  ticketPrice: Prisma.Decimal;
  imageUrl: string | null;
  status: EventStatus;
}

export interface UpdateEventRecord {
  title?: string;
  description?: string;
  category?: string;
  venue?: string;
  city?: string;
  eventDate?: Date;
  totalSeats?: number;
  availableSeats?: number;
  ticketPrice?: Prisma.Decimal;
  imageUrl?: string | null;
  status?: EventStatus;
}

export const eventRepository = {
  async findMany(query: ListEventsQuery): Promise<{ items: Event[]; total: number }> {
    const where: Prisma.EventWhereInput = {};

    if (query.status) {
      where.status = query.status;
    }

    if (query.category) {
      where.category = { equals: query.category, mode: 'insensitive' };
    }

    if (query.city) {
      where.city = { equals: query.city, mode: 'insensitive' };
    }

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
        { venue: { contains: query.search, mode: 'insensitive' } },
        { city: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await prisma.$transaction([
      prisma.event.findMany({
        where,
        orderBy: { [query.sortBy]: query.sortOrder },
        skip,
        take: query.limit,
      }),
      prisma.event.count({ where }),
    ]);

    return { items, total };
  },

  async findById(id: string): Promise<Event | null> {
    return prisma.event.findUnique({ where: { id } });
  },

  async create(data: CreateEventRecord): Promise<Event> {
    return prisma.event.create({ data });
  },

  async update(id: string, data: UpdateEventRecord): Promise<Event> {
    return prisma.event.update({
      where: { id },
      data,
    });
  },

  async delete(id: string): Promise<Event> {
    return prisma.event.delete({ where: { id } });
  },

  async countBookingsForEvent(eventId: string): Promise<number> {
    return prisma.booking.count({ where: { eventId } });
  },
};
