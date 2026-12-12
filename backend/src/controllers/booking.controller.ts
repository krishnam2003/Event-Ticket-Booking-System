import { Request, Response } from 'express';
import { bookingService } from '../services/booking.service';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/apiResponse';
import { CreateBookingInput, ListBookingsQuery } from '../validators/booking.validator';

export const bookingController = {
  create: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const booking = await bookingService.createBooking(req.user, req.body as CreateBookingInput);
    sendSuccess(res, 201, 'Booking confirmed successfully', booking);
  }),

  list: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const query = req.query as unknown as ListBookingsQuery;
    const { bookings, meta } = await bookingService.listBookings(req.user, query);
    sendSuccess(res, 200, 'Bookings retrieved successfully', bookings, meta);
  }),

  getById: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const booking = await bookingService.getBookingById(req.user, req.params.id);
    sendSuccess(res, 200, 'Booking retrieved successfully', booking);
  }),

  cancel: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const booking = await bookingService.cancelBooking(req.user, req.params.id);
    sendSuccess(res, 200, 'Booking cancelled successfully', booking);
  }),
};
