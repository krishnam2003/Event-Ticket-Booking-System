import { Router } from 'express';
import { bookingController } from '../controllers/booking.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validateRequest } from '../middleware/validate';
import {
  bookingIdParamSchema,
  createBookingSchema,
  listBookingsQuerySchema,
} from '../validators/booking.validator';

const router = Router();

router.use(authenticate);

router.post('/', validateRequest({ body: createBookingSchema }), bookingController.create);

router.get('/', validateRequest({ query: listBookingsQuerySchema }), bookingController.list);

router.get('/:id', validateRequest({ params: bookingIdParamSchema }), bookingController.getById);

router.patch(
  '/:id/cancel',
  validateRequest({ params: bookingIdParamSchema }),
  bookingController.cancel,
);

export default router;
