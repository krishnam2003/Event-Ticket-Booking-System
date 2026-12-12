import { Request, Response } from 'express';
import { authService } from '../services/auth.service';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/apiResponse';
import { LoginInput, RegisterInput } from '../validators/auth.validator';

export const authController = {
  register: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.register(req.body as RegisterInput);
    sendSuccess(res, 201, 'User registered successfully', result);
  }),

  login: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.login(req.body as LoginInput);
    sendSuccess(res, 200, 'Login successful', result);
  }),

  me: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const user = await authService.getProfile(req.user.userId);
    sendSuccess(res, 200, 'Authenticated user profile retrieved', { user });
  }),

  logout: asyncHandler(async (_req: Request, res: Response) => {
    sendSuccess(res, 200, 'Logged out successfully', { loggedOut: true });
  }),
};
