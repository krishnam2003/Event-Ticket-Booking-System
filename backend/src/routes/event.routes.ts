import { Role } from '@prisma/client';
import { Router } from 'express';
import { eventController } from '../controllers/event.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { validateRequest } from '../middleware/validate';
import {
  createEventSchema,
  eventIdParamSchema,
  listEventsQuerySchema,
  updateEventSchema,
} from '../validators/event.validator';

const router = Router();

router.get('/', validateRequest({ query: listEventsQuerySchema }), eventController.list);

router.get('/:id', validateRequest({ params: eventIdParamSchema }), eventController.getById);

router.post(
  '/',
  authenticate,
  authorize(Role.ADMIN),
  validateRequest({ body: createEventSchema }),
  eventController.create,
);

router.put(
  '/:id',
  authenticate,
  authorize(Role.ADMIN),
  validateRequest({ params: eventIdParamSchema, body: updateEventSchema }),
  eventController.update,
);

router.delete(
  '/:id',
  authenticate,
  authorize(Role.ADMIN),
  validateRequest({ params: eventIdParamSchema }),
  eventController.remove,
);

export default router;
