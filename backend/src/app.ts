import express, { Application, Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import cookieParser from 'cookie-parser';

import { config } from '@config/env';
import { isOriginAllowed } from '@config/cors';
import { logger } from '@config/logger';
import { httpLogger } from '@middleware/logger.middleware';
import { errorHandler, notFoundHandler } from '@middleware/error.middleware';
import { globalLimiter } from '@middleware/rateLimit.middleware';
import apiRouter from '@routes/index';

// ---------------------------------------------------------------------------
// Factory — returns a configured Express Application
// ---------------------------------------------------------------------------

export function createApp(): Application {
  const app = express();

  // -------------------------------------------------------------------------
  // Trust proxy (required when running behind Nginx / load balancer)
  // -------------------------------------------------------------------------
  app.set('trust proxy', 1);

  // -------------------------------------------------------------------------
  // Security headers
  // -------------------------------------------------------------------------
  app.use(
    helmet({
      // Allow same-origin iframes for admin tools; tighten in production as needed
      frameguard: { action: 'sameorigin' },
      // Keep referrer info within origin only
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      // Inline scripts are required for certain SSR pages; adjust CSP per frontend needs
      contentSecurityPolicy: config.NODE_ENV === 'production' ? undefined : false,
    }),
  );

  // -------------------------------------------------------------------------
  // CORS
  // -------------------------------------------------------------------------
  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow non-browser clients (curl, Postman) and configured origins
        if (!origin || isOriginAllowed(origin)) {
          return callback(null, true);
        }
        logger.warn('[CORS] Rejected origin', { origin });
        return callback(new Error(`CORS: Origin ${origin} is not allowed`));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID'],
      exposedHeaders: ['X-Request-ID', 'X-RateLimit-Remaining'],
      maxAge: 86_400, // 24 h preflight cache
    }),
  );

  // -------------------------------------------------------------------------
  // Global rate limiter — brute-force protection
  // Stricter per-endpoint limiting for login/register/forgot-password/
  // reset-password is applied directly in auth.routes.ts via authLimiter,
  // so it doesn't throttle already-authenticated calls sharing the same
  // /api/v1/auth prefix (profile, logout, change-password, refresh-token).
  // -------------------------------------------------------------------------
  app.use(globalLimiter);

  // -------------------------------------------------------------------------
  // Body parsing + compression
  // -------------------------------------------------------------------------
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));
  app.use(compression());

  // -------------------------------------------------------------------------
  // Cookie parser
  // -------------------------------------------------------------------------
  app.use(cookieParser(config.COOKIE_SECRET));

  // -------------------------------------------------------------------------
  // HTTP request logging
  // -------------------------------------------------------------------------
  app.use(httpLogger);

  // -------------------------------------------------------------------------
  // Request ID — attach a unique identifier to each incoming request so it
  // can be correlated across logs, responses, and downstream services.
  // -------------------------------------------------------------------------
  app.use((req: Request, res: Response, next: NextFunction) => {
    const requestId =
      (req.headers['x-request-id'] as string | undefined) ??
      `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    req.headers['x-request-id'] = requestId;
    res.setHeader('X-Request-ID', requestId);
    next();
  });

  // -------------------------------------------------------------------------
  // API routes
  // -------------------------------------------------------------------------
  app.use('/api', apiRouter);

  // -------------------------------------------------------------------------
  // 404 — must come after all routes
  // -------------------------------------------------------------------------
  app.use(notFoundHandler);

  // -------------------------------------------------------------------------
  // Global error handler — must be the LAST middleware (4 params)
  // -------------------------------------------------------------------------
  app.use(errorHandler);

  return app;
}
