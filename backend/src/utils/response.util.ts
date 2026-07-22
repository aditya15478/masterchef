import { Response } from 'express';
import { PaginatedResult } from '@app-types/index';

// ---------------------------------------------------------------------------
// Standard success envelope
// ---------------------------------------------------------------------------

/**
 * Send a successful JSON response.
 *
 * @param res        Express Response object
 * @param data       Payload to return under the `data` key
 * @param message    Human-readable success message (default: 'Success')
 * @param statusCode HTTP status code (default: 200)
 */
export const successResponse = (
  res: Response,
  data: unknown,
  message = 'Success',
  statusCode = 200,
): Response =>
  res.status(statusCode).json({
    success: true,
    message,
    data,
  });

// ---------------------------------------------------------------------------
// Standard error envelope
// ---------------------------------------------------------------------------

/**
 * Send an error JSON response.
 *
 * @param res        Express Response object
 * @param message    Human-readable error description
 * @param statusCode HTTP status code (default: 500)
 * @param errors     Optional validation errors or extra debug info
 */
export const errorResponse = (
  res: Response,
  message: string,
  statusCode = 500,
  errors?: unknown,
): Response =>
  res.status(statusCode).json({
    success: false,
    message,
    ...(errors !== undefined && { errors }),
  });

// ---------------------------------------------------------------------------
// Paginated success envelope
// ---------------------------------------------------------------------------

/**
 * Send a paginated list response.
 * Spreads the PaginatedResult fields directly onto the root of the payload
 * so clients can access `data`, `total`, `page`, etc. at the top level.
 *
 * @param res     Express Response object
 * @param result  The paginated result produced by buildPaginatedResult()
 * @param message Human-readable success message (default: 'Success')
 */
export const paginatedResponse = <T>(
  res: Response,
  result: PaginatedResult<T>,
  message = 'Success',
): Response =>
  res.status(200).json({
    success: true,
    message,
    ...result,
  });
