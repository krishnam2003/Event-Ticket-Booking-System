import { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { AppError } from '../utils/AppError';

interface ErrorResponseBody {
  success: false;
  code: string;
  message: string;
  errors?: unknown;
  stack?: string;
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  let statusCode = 500;
  let code = 'INTERNAL_ERROR';
  let message = 'An unexpected error occurred';
  let errors: unknown;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    code = err.code;
    message = err.message;
    errors = err.details;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Validation failed';
    errors = err.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
  } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      statusCode = 409;
      code = 'CONFLICT';
      message = 'A record with this unique value already exists';
    } else if (err.code === 'P2025') {
      statusCode = 404;
      code = 'NOT_FOUND';
      message = 'Requested resource was not found';
    } else if (err.code === 'P2003') {
      statusCode = 409;
      code = 'REFERENCE_CONFLICT';
      message = 'Operation violates a relational reference constraint';
    } else {
      statusCode = 400;
      code = 'DATABASE_ERROR';
      message = 'Database request could not be completed';
    }
  } else if (err instanceof SyntaxError && 'body' in err) {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'Malformed JSON request payload';
  } else if (err instanceof Error && err.name === 'TokenExpiredError') {
    statusCode = 401;
    code = 'TOKEN_EXPIRED';
    message = 'Authentication token has expired';
  } else if (err instanceof Error && err.name === 'JsonWebTokenError') {
    statusCode = 401;
    code = 'INVALID_TOKEN';
    message = 'Invalid authentication token';
  }

  if (statusCode >= 500) {
    logger.error('Unhandled server error', {
      method: req.method,
      path: req.originalUrl,
      error: err instanceof Error ? err.message : String(err),
      stack: err instanceof Error ? err.stack : undefined,
    });
  } else {
    logger.warn('Operational request error', {
      method: req.method,
      path: req.originalUrl,
      statusCode,
      code,
      message,
    });
  }

  const responseBody: ErrorResponseBody = {
    success: false,
    code,
    message,
  };

  if (errors !== undefined) {
    responseBody.errors = errors;
  }

  if (env.NODE_ENV === 'development' && statusCode >= 500 && err instanceof Error) {
    responseBody.stack = err.stack;
  }

  res.status(statusCode).json(responseBody);
}
