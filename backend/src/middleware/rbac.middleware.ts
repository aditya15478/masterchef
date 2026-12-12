import { Request, Response, NextFunction, RequestHandler } from 'express';
import { Role } from '@prisma/client';
import { authenticate } from './auth.middleware';

// ---------------------------------------------------------------------------
// requireRole — composable RBAC guard
// ---------------------------------------------------------------------------

/**
 * Builds a middleware chain that:
 *   1. Authenticates the request (via `authenticate`)
 *   2. Checks that `req.user.role` is one of the supplied `roles`
 *
 * Responds with:
 *   - 401 when authentication fails (delegated to `authenticate`)
 *   - 403 `{ success: false, message: "Forbidden" }` when the role is not
 *     in the allowed list
 *
 * Usage:
 *   router.get('/admin-only', requireRole([Role.ADMIN]), handler)
 *   router.get('/chef-or-admin', requireRole([Role.CHEF, Role.ADMIN]), handler)
 */
export function requireRole(roles: Role[]): RequestHandler[] {
  const roleSet = new Set<string>(roles);

  const guard: RequestHandler = (req: Request, res: Response, next: NextFunction): void => {
    // req.user is guaranteed to exist here because `authenticate` ran first
    // and would have already terminated the request on failure.
    const userRole = req.user?.role;

    if (!userRole || !roleSet.has(userRole)) {
      res.status(403).json({
        success: false,
        message: 'Forbidden: you do not have permission to access this resource',
        code: 'INSUFFICIENT_PERMISSIONS',
      });
      return;
    }

    next();
  };

  // Return as an array so Express processes authenticate first, then guard
  return [authenticate, guard];
}

// ---------------------------------------------------------------------------
// Convenience role guards
// ---------------------------------------------------------------------------

/** Allows only ADMIN users. */
export const requireAdmin: RequestHandler[] = requireRole([Role.ADMIN]);

/** Allows CHEF users and Super Admin (ADMIN). */
export const requireChef: RequestHandler[] = requireRole([Role.CHEF, Role.ADMIN]);

/** Allows USER (customer) users and Super Admin (ADMIN). */
export const requireUser: RequestHandler[] = requireRole([Role.USER, Role.ADMIN]);

/**
 * Allows any authenticated user regardless of role.
 * Equivalent to calling `authenticate` directly, but named for intent clarity.
 */
export const requireAny: RequestHandler = authenticate;
