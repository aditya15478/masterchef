import { Router, RequestHandler } from 'express';
import { Role } from '@prisma/client';
import { authenticate } from '@middleware/auth.middleware';
import { requireRole, requireAdmin, requireUser } from '@middleware/rbac.middleware';
import { validate } from '@middleware/validate.middleware';
import { requestController } from '@controllers/request.controller';
import { createRequestSchema, updateRequestSchema } from '@validators/request.validator';
import { AuthRequest } from '@app-types/index';
import { Response, NextFunction } from 'express';

// ---------------------------------------------------------------------------
// Helper â€” wrap controller methods so `this` is bound correctly
// ---------------------------------------------------------------------------

type ControllerMethod = (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => Promise<void>;

function handler(fn: ControllerMethod): RequestHandler {
  return (req, res, next) => fn(req as AuthRequest, res, next);
}

// ---------------------------------------------------------------------------
// Router
// ---------------------------------------------------------------------------

const router = Router();

/**
 * POST /api/v1/requests
 * Create a new cooking request.
 * Only customers (USER role) may create requests.
 */
router.post(
  '/',
  ...(requireUser as RequestHandler[]),
  validate(createRequestSchema),
  handler(requestController.create.bind(requestController)),
);

/**
 * GET /api/v1/requests
 * List all requests â€” ADMIN only.
 */
router.get(
  '/',
  ...(requireAdmin as RequestHandler[]),
  handler(requestController.getAll.bind(requestController)),
);

/**
 * GET /api/v1/requests/open
 * List all OPEN requests â€” CHEF only (browse available jobs).
 * Must be declared before /:id to avoid route shadowing.
 */
router.get(
  '/open',
  ...(requireRole([Role.CHEF]) as RequestHandler[]),
  handler(requestController.getOpen.bind(requestController)),
);

/**
 * GET /api/v1/requests/my
 * List the caller's own requests.
 * Accessible to USER (customer) and CHEF; CHEFs will receive an empty list
 * as they do not create requests.
 */
router.get(
  '/my',
  ...(requireRole([Role.USER, Role.CHEF]) as RequestHandler[]),
  handler(requestController.getMine.bind(requestController)),
);

/**
 * GET /api/v1/requests/:id
 * Fetch a single request.
 * Any authenticated user may view a request.
 */
router.get(
  '/:id',
  authenticate as RequestHandler,
  handler(requestController.getById.bind(requestController)),
);

/**
 * PATCH /api/v1/requests/:id
 * Update mutable fields on a request.
 * Only the request owner (USER) may update; request must still be OPEN.
 */
router.patch(
  '/:id',
  ...(requireUser as RequestHandler[]),
  validate(updateRequestSchema),
  handler(requestController.update.bind(requestController)),
);

/**
 * PATCH /api/v1/requests/:id/cancel
 * Cancel an open request (owner only) without hard-deleting it.
 * Must be declared before /:id to avoid route shadowing.
 */
router.patch(
  '/:id/cancel',
  ...(requireUser as RequestHandler[]),
  handler(requestController.cancel.bind(requestController)),
);

/**
 * DELETE /api/v1/requests/:id
 * Hard-delete a request.
 * USER may delete their own OPEN or CANCELLED requests.
 * ADMIN may delete any request regardless of status.
 */
router.delete(
  '/:id',
  ...(requireRole([Role.USER, Role.ADMIN]) as RequestHandler[]),
  handler(requestController.delete.bind(requestController)),
);

export default router;
