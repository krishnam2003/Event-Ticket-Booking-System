import { EventStatus } from '@prisma/client';
import { z } from 'zod';

export const eventIdParamSchema = z.object({
  id: z.string().uuid('Invalid event ID format'),
});

export const listEventsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
  search: z.string().trim().max(150).optional(),
  category: z.string().trim().max(80).optional(),
  city: z.string().trim().max(120).optional(),
  status: z.nativeEnum(EventStatus).optional(),
  sortBy: z.enum(['eventDate', 'ticketPrice', 'createdAt', 'availableSeats']).default('eventDate'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
});

const optionalImageUrlSchema = z
  .union([z.string().trim().url('Image URL must be a valid URL').max(500), z.literal(''), z.null()])
  .optional()
  .transform((val) => (val === '' || val === undefined ? null : val));

export const createEventSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(200),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(5000),
  category: z.string().trim().min(2, 'Category is required').max(80),
  venue: z.string().trim().min(2, 'Venue is required').max(200),
  city: z.string().trim().min(2, 'City is required').max(120),
  eventDate: z.coerce
    .date({ invalid_type_error: 'Event date must be a valid ISO date' })
    .refine((date) => date.getTime() > Date.now(), 'Event date must be in the future'),
  totalSeats: z.coerce
    .number()
    .int('Total seats must be an integer')
    .min(1, 'Total seats must be at least 1')
    .max(100000, 'Total seats cannot exceed 100,000'),
  ticketPrice: z.coerce
    .number()
    .min(0, 'Ticket price cannot be negative')
    .max(100000, 'Ticket price cannot exceed 100,000'),
  imageUrl: optionalImageUrlSchema,
  status: z.nativeEnum(EventStatus).default(EventStatus.ACTIVE),
});

export const updateEventSchema = z
  .object({
    title: z.string().trim().min(3).max(200).optional(),
    description: z.string().trim().min(10).max(5000).optional(),
    category: z.string().trim().min(2).max(80).optional(),
    venue: z.string().trim().min(2).max(200).optional(),
    city: z.string().trim().min(2).max(120).optional(),
    eventDate: z.coerce
      .date({ invalid_type_error: 'Event date must be a valid ISO date' })
      .optional(),
    totalSeats: z.coerce.number().int().min(1).max(100000).optional(),
    ticketPrice: z.coerce.number().min(0).max(100000).optional(),
    imageUrl: optionalImageUrlSchema,
    status: z.nativeEnum(EventStatus).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export type ListEventsQuery = z.infer<typeof listEventsQuerySchema>;
export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
