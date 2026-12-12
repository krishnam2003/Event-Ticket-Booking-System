import { BookingStatus } from '@prisma/client';
import { z } from 'zod';

export const bookingIdParamSchema = z.object({
  id: z.string().uuid('Invalid booking ID format'),
});

export const createBookingSchema = z.object({
  eventId: z.string().uuid('Invalid event ID format'),
  quantity: z
    .number({ invalid_type_error: 'Quantity must be a positive integer' })
    .int('Quantity must be a positive integer')
    .min(1, 'Quantity must be at least 1')
    .max(100000, 'Quantity exceeds maximum allowed tickets'),
});

export const listBookingsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.nativeEnum(BookingStatus).optional(),
  eventId: z.string().uuid('Invalid event ID format').optional(),
  userId: z.string().uuid('Invalid user ID format').optional(),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type ListBookingsQuery = z.infer<typeof listBookingsQuerySchema>;
