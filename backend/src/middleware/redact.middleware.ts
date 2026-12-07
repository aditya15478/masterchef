import { Request, Response, NextFunction } from 'express';
import { Role } from '@prisma/client';
import { AuthRequest } from '@app-types/index';

/** Fields only admins may see in API responses. */
const ADMIN_ONLY_KEYS = new Set(['cancellationReason']);

function strip(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(strip);
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (!ADMIN_ONLY_KEYS.has(k)) out[k] = strip(v);
    }
    return out;
  }
  return value;
}

/**
 * Removes admin-only fields (the cancellation reason) from every JSON response
 * unless the caller is an ADMIN. Mount after authentication data is available —
 * it resolves the role lazily when the response is sent.
 */
export function redactAdminOnlyFields(req: Request, res: Response, next: NextFunction): void {
  const json = res.json.bind(res);
  res.json = (body: unknown) => {
    const role = (req as AuthRequest).user?.role;
    return json(role === Role.ADMIN ? body : strip(body));
  };
  next();
}
