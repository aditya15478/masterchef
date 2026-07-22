import rateLimit, { RateLimitRequestHandler, Options } from 'express-rate-limit';
import { Request, Response } from 'express';
import { COOKIE_NAMES } from '@constants/index';

// ---------------------------------------------------------------------------
// Shared response factory
// ---------------------------------------------------------------------------

function rateLimitResponse(message: string, code: string): Partial<Options> {
  return {
    standardHeaders: true,   // Emit RateLimit-* headers (RFC 6585 draft)
    legacyHeaders: false,     // Do not emit X-RateLimit-* headers
    message: {
      success: false,
      message,
      code,
    },
    handler(req: Request, res: Response): void {
      res.status(429).json({
        success: false,
        message,
        code,
        retryAfter: res.getHeader('Retry-After'),
      });
    },
  };
}

// ---------------------------------------------------------------------------
// globalLimiter — wide safety net for every endpoint
// ---------------------------------------------------------------------------

/**
 * Applied to all routes.
 * Allows up to 200 requests per 15-minute window per IP.
 * Health-check endpoints are excluded to prevent false alerting.
 */
export const globalLimiter: RateLimitRequestHandler = rateLimit({
  windowMs: 15 * 60 * 1_000, // 15 minutes
  max: 200,
  ...rateLimitResponse(
    'Too many requests from this IP, please try again in 15 minutes.',
    'RATE_LIMIT_EXCEEDED',
  ),
  skip: (req: Request) => req.path === '/health',
});

// ---------------------------------------------------------------------------
// authLimiter — tight throttle for authentication endpoints
// ---------------------------------------------------------------------------

/**
 * Applied to /api/v1/auth/* routes.
 * Allows up to 10 requests per 15-minute window per IP.
 * Skips rate limiting when the request already carries a valid auth cookie,
 * so token-refresh calls from authenticated sessions are not penalised.
 */
export const authLimiter: RateLimitRequestHandler = rateLimit({
  windowMs: 15 * 60 * 1_000, // 15 minutes
  max: 10,
  ...rateLimitResponse(
    'Too many authentication attempts from this IP, please try again in 15 minutes.',
    'AUTH_RATE_LIMIT_EXCEEDED',
  ),
  skip: (req: Request): boolean => {
    // If an accessToken cookie is already present the user is authenticated;
    // skip the strict auth limiter so token refresh endpoints remain usable.
    return Boolean(req.cookies?.[COOKIE_NAMES.ACCESS_TOKEN]);
  },
});

// ---------------------------------------------------------------------------
// apiLimiter — per-minute guard for general API routes
// ---------------------------------------------------------------------------

/**
 * Applied to specific high-traffic or resource-intensive API routes.
 * Allows up to 60 requests per 1-minute window per IP — one per second on
 * average, with short bursts permitted.
 */
export const apiLimiter: RateLimitRequestHandler = rateLimit({
  windowMs: 60 * 1_000, // 1 minute
  max: 60,
  ...rateLimitResponse(
    'API rate limit exceeded, please slow down your request rate.',
    'API_RATE_LIMIT_EXCEEDED',
  ),
});
