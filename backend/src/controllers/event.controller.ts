import { Request, Response } from 'express';
import { eventService } from '../services/event.service';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/apiResponse';
import { CreateEventInput, ListEventsQuery, UpdateEventInput } from '../validators/event.validator';

export const eventController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const query = req.query as unknown as ListEventsQuery;
    const { events, meta } = await eventService.listEvents(query);
    sendSuccess(res, 200, 'Events retrieved successfully', events, meta);
  }),

  getById: asyncHandler(async (req: Request, res: Response) => {
    const event = await eventService.getEventById(req.params.id);
    sendSuccess(res, 200, 'Event retrieved successfully', event);
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const event = await eventService.createEvent(req.body as CreateEventInput);
    sendSuccess(res, 201, 'Event created successfully', event);
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const event = await eventService.updateEvent(req.params.id, req.body as UpdateEventInput);
    sendSuccess(res, 200, 'Event updated successfully', event);
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    await eventService.deleteEvent(req.params.id);
    sendSuccess(res, 200, 'Event deleted successfully', { deleted: true });
  }),
};
