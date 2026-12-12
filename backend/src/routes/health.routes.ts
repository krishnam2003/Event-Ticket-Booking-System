import { Router } from 'express';
import { checkDatabaseHealth } from '../config/database';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/apiResponse';
import { AppError } from '../utils/AppError';

const router = Router();

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const dbHealthy = await checkDatabaseHealth();
    if (!dbHealthy) {
      throw new AppError('Database connection is unavailable', 503, 'DATABASE_UNAVAILABLE');
    }

    sendSuccess(res, 200, 'Service is healthy', {
      status: 'ok',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  }),
);

export default router;
