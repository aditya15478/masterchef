import morgan, { StreamOptions } from 'morgan';
import { Request, Response } from 'express';
import { config } from '@config/env';
import { morganStream } from '@config/logger';

// ---------------------------------------------------------------------------
// Custom token: sanitised request body
// Strip passwords and secrets before they reach the log stream
// ---------------------------------------------------------------------------

morgan.token('body', (req: Request): string => {
  if (!req.body || Object.keys(req.body as object).length === 0) return '-';

  const SENSITIVE_KEYS = new Set([
    'password',
    'password_hash',
    'passwordConfirm',
    'token',
    'refreshToken',
    'secret',
    'cvv',
    'card',
    'cardNumber',
  ]);

  const sanitized = Object.fromEntries(
    Object.entries(req.body as Record<string, unknown>).map(([k, v]) => [
      k,
      SENSITIVE_KEYS.has(k.toLowerCase()) ? '[REDACTED]' : v,
    ]),
  );
  return JSON.stringify(sanitized);
});

// ---------------------------------------------------------------------------
// Custom token: authenticated user id (available after authenticate runs)
// ---------------------------------------------------------------------------

morgan.token('user-id', (req: Request): string => {
  return req.user?.userId ?? 'anonymous';
});

// ---------------------------------------------------------------------------
// Format strings
// ---------------------------------------------------------------------------

/** Concise, human-readable format for local development */
const DEV_FORMAT =
  ':method :url :status :response-time ms :res[content-length]b | uid=:user-id body=:body';

/** Structured JSON format for production log aggregators (Datadog, ELK, etc.) */
const PROD_FORMAT = JSON.stringify({
  method: ':method',
  url: ':url',
  status: ':status',
  responseTimeMs: ':response-time',
  contentLength: ':res[content-length]',
  remoteAddr: ':remote-addr',
  userAgent: ':user-agent',
  referrer: ':referrer',
  date: ':date[iso]',
  userId: ':user-id',
});

// ---------------------------------------------------------------------------
// Middleware export
// ---------------------------------------------------------------------------

const stream: StreamOptions = { write: morganStream.write };

/**
 * HTTP request logger middleware.
 *
 * - Development: concise coloured single-line output via the dev format.
 * - Production: structured JSON piped through Winston → daily rotating log files.
 * - Health-check requests are skipped (status < 400) to reduce noise.
 */
export const httpLogger = morgan(config.NODE_ENV === 'development' ? DEV_FORMAT : PROD_FORMAT, {
  stream,
  skip: (req: Request, res: Response): boolean =>
    req.path === '/health' && res.statusCode < 400,
});
