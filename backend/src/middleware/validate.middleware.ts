import { Request, Response, NextFunction, RequestHandler } from 'express';
import { ZodType, ZodTypeDef, ZodError, z } from 'zod';

// ---------------------------------------------------------------------------
// Validation target
// ---------------------------------------------------------------------------

/**
 * Which part of the request to validate.
 * Defaults to `'body'` — the most common case.
 */
export type ValidationTarget = 'body' | 'query' | 'params';

// ---------------------------------------------------------------------------
// Formatted error shape
// ---------------------------------------------------------------------------

interface FieldError {
  path: string;
  message: string;
}

// ---------------------------------------------------------------------------
// validate middleware factory
// ---------------------------------------------------------------------------

/**
 * Returns an Express `RequestHandler` that validates `req[target]` against
 * the supplied Zod schema.
 *
 * On success:
 *   - Overwrites `req[target]` with the parsed (and transformed) data so
 *     downstream handlers receive fully-typed, coerced values.
 *   - Calls `next()`.
 *
 * On `ZodError`:
 *   - Responds immediately with HTTP 422 and a structured error body:
 *     ```json
 *     {
 *       "success": false,
 *       "message": "Validation failed",
 *       "errors": [{ "path": "email", "message": "Invalid email" }]
 *     }
 *     ```
 *
 * On unexpected errors (schema throws a non-Zod error):
 *   - Forwards the error to the global error handler via `next(err)`.
 *
 * @example
 * // Validate request body
 * router.post('/register', validate(registerSchema), authController.register);
 *
 * @example
 * // Validate query params
 * router.get('/chefs', validate(chefQuerySchema, 'query'), chefController.list);
 */
export function validate<T>(
  schema: ZodType<T, ZodTypeDef, unknown>,
  target: ValidationTarget = 'body',
): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const parsed = schema.parse(req[target]);

      // Replace the request target with parsed, transformed data
      // Cast is safe because ZodSchema<T>.parse always returns T
      (req as unknown as Record<string, unknown>)[target] = parsed;

      next();
    } catch (err) {
      if (err instanceof ZodError) {
        const errors: FieldError[] = err.errors.map((issue) => ({
          path: issue.path.join('.') || target,
          message: issue.message,
        }));

        res.status(422).json({
          success: false,
          message: 'Validation failed',
          code: 'VALIDATION_ERROR',
          errors,
        });
        return;
      }

      // Unexpected error — let the global handler deal with it
      next(err);
    }
  };
}

// ---------------------------------------------------------------------------
// Convenience: validate body with an inline schema object
// ---------------------------------------------------------------------------

/**
 * Shorthand for `validate(z.object(shape))` — useful for quick inline schemas.
 *
 * @example
 * router.post('/login', validateBody({ email: z.string().email(), password: z.string().min(8) }), handler);
 */
export function validateBody<T extends z.ZodRawShape>(
  shape: T,
): RequestHandler {
  return validate(z.object(shape));
}
