import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { JsonWebTokenError } from 'jsonwebtoken';
import { MulterError } from 'multer';
import { logger } from '@config/logger';
import { config } from '@config/env';

// ---------------------------------------------------------------------------
// Custom application error
// ---------------------------------------------------------------------------

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly code?: string;

  constructor(message: string, statusCode = 500, code?: string, isOperational = true) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.code = code;
    // Restore prototype chain for `instanceof` checks across module boundaries
    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace(this, this.constructor);
  }
}

// ---------------------------------------------------------------------------
// Prisma error shape (no hard dependency on @prisma/client internals)
// ---------------------------------------------------------------------------

interface PrismaError extends Error {
  code?: string;
  meta?: Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// Consistent error response envelope
// ---------------------------------------------------------------------------

interface ErrorResponseBody {
  success: false;
  message: string;
  code?: string;
  errors?: Array<{ path: string; message: string }>;
  stack?: string;
}

// ---------------------------------------------------------------------------
// Global error handler
// ---------------------------------------------------------------------------

/**
 * Four-argument Express error handler — must be registered LAST in app.ts.
 *
 * Maps well-known error types to deterministic HTTP responses and logs 5xx
 * errors through Winston so they appear in the error log files.
 */
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
): void {
  let statusCode = 500;
  let message = 'Internal server error';
  let code: string | undefined;
  let errors: Array<{ path: string; message: string }> | undefined;

  // -------------------------------------------------------------------------
  // 1. AppError — intentional, operational errors thrown by application code
  // -------------------------------------------------------------------------
  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    code = err.code;

    if (!err.isOperational) {
      // Non-operational AppError is a programmer mistake — log at error level
      logger.error('[AppError:NonOperational]', {
        message: err.message,
        stack: err.stack,
        statusCode,
      });
    } else if (statusCode >= 500) {
      logger.error('[AppError:5xx]', { message: err.message, statusCode, code });
    } else {
      logger.warn('[AppError]', { message, statusCode, code });
    }
  }
  // -------------------------------------------------------------------------
  // 2. ZodError — schema validation failures from request validators
  // -------------------------------------------------------------------------
  else if (err instanceof ZodError) {
    statusCode = 422;
    message = 'Validation failed';
    code = 'VALIDATION_ERROR';
    errors = err.errors.map((issue) => ({
      path: issue.path.join('.') || 'body',
      message: issue.message,
    }));
    logger.warn('[ZodError] Validation failed', { errors });
  }
  // -------------------------------------------------------------------------
  // 3. JsonWebTokenError — malformed or tampered tokens
  // -------------------------------------------------------------------------
  else if (err instanceof JsonWebTokenError) {
    statusCode = 401;
    message = 'Invalid authentication token';
    code = 'INVALID_TOKEN';
    logger.warn('[JsonWebTokenError]', { message: err.message });
  }
  // -------------------------------------------------------------------------
  // 4. MulterError — file upload violations (size, count, field name)
  // -------------------------------------------------------------------------
  else if (err instanceof MulterError) {
    statusCode = 400;
    code = 'UPLOAD_ERROR';

    switch (err.code) {
      case 'LIMIT_FILE_SIZE':
        message = 'File size exceeds the permitted limit';
        break;
      case 'LIMIT_FILE_COUNT':
        message = 'Too many files uploaded';
        break;
      case 'LIMIT_UNEXPECTED_FILE':
        message = `Unexpected file field: ${err.field ?? 'unknown'}`;
        break;
      default:
        message = `File upload error: ${err.message}`;
    }
    logger.warn('[MulterError]', { code: err.code, field: err.field, message: err.message });
  }
  // -------------------------------------------------------------------------
  // 5. Plain Error — covers Prisma client errors and anything else Error-shaped
  // -------------------------------------------------------------------------
  else if (err instanceof Error) {
    const prismaErr = err as PrismaError;

    switch (prismaErr.code) {
      // Unique constraint violation — e.g. duplicate email
      case 'P2002': {
        statusCode = 409;
        code = 'CONFLICT';
        const fields = (prismaErr.meta?.target as string[] | undefined)?.join(', ');
        message = fields
          ? `A record with that ${fields} already exists`
          : 'A record with that value already exists';
        logger.warn('[Prisma:P2002] Unique constraint', { meta: prismaErr.meta });
        break;
      }
      // Record not found — e.g. findUniqueOrThrow / updateOrThrow
      case 'P2025': {
        statusCode = 404;
        code = 'NOT_FOUND';
        message =
          typeof prismaErr.meta?.cause === 'string'
            ? prismaErr.meta.cause
            : 'Record not found';
        logger.warn('[Prisma:P2025] Record not found', { meta: prismaErr.meta });
        break;
      }
      // Foreign key constraint failure
      case 'P2003': {
        statusCode = 400;
        code = 'FOREIGN_KEY_VIOLATION';
        const field = (prismaErr.meta?.field_name as string | undefined) ?? 'a related record';
        message = `Foreign key constraint failed on field: ${field}`;
        logger.warn('[Prisma:P2003] Foreign key violation', { meta: prismaErr.meta });
        break;
      }
      // Malformed JSON body — Express sets `body` on SyntaxError
      default: {
        if (err instanceof SyntaxError && 'body' in err) {
          statusCode = 400;
          code = 'INVALID_JSON';
          message = 'Malformed JSON in request body';
          logger.warn('[SyntaxError] Malformed JSON body');
        } else {
          // Unhandled — 500
          statusCode = 500;
          message = 'Internal server error';
          logger.error('[UnhandledError]', {
            message: err.message,
            stack: err.stack,
            url: req.originalUrl,
            method: req.method,
          });
        }
      }
    }
  }
  // -------------------------------------------------------------------------
  // 6. Non-Error unknowns (e.g. thrown string literals)
  // -------------------------------------------------------------------------
  else {
    statusCode = 500;
    message = 'Internal server error';
    logger.error('[UnknownError] Non-Error thrown', {
      err,
      url: req.originalUrl,
      method: req.method,
    });
  }

  // -------------------------------------------------------------------------
  // Log all 5xx responses for operator alerting
  // -------------------------------------------------------------------------
  if (statusCode >= 500) {
    logger.error('[ErrorHandler:5xx]', {
      statusCode,
      message,
      code,
      method: req.method,
      url: req.originalUrl,
      ip: req.ip,
      stack: err instanceof Error ? err.stack : undefined,
    });
  }

  // -------------------------------------------------------------------------
  // Send response
  // -------------------------------------------------------------------------
  const body: ErrorResponseBody = {
    success: false,
    message,
    ...(code !== undefined && { code }),
    ...(errors !== undefined && { errors }),
    // Include stack trace in development only
    ...(config.NODE_ENV === 'development' && err instanceof Error && { stack: err.stack }),
  };

  res.status(statusCode).json(body);
}

// ---------------------------------------------------------------------------
// 404 handler — register AFTER all routes, BEFORE errorHandler
// ---------------------------------------------------------------------------

/**
 * Catches requests that did not match any route and returns a consistent
 * 404 JSON response. Must be mounted after all route registrations.
 */
export function notFound(req: Request, res: Response): void {
  res.status(404).json({
    success: false,
    message: `Cannot ${req.method} ${req.originalUrl}`,
    code: 'ROUTE_NOT_FOUND',
  });
}

// Keep the old export name working for app.ts which imports notFoundHandler
export { notFound as notFoundHandler };
