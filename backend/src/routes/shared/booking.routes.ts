import { Router, RequestHandler } from 'express';
import { Role } from '@prisma/client';
import { authenticate } from '@middleware/auth.middleware';
import { requireRole, requireAdmin, requireChef, requireUser } from '@middleware/rbac.middleware';
import { validate } from '@middleware/validate.middleware';
import { bookingController } from '@controllers/booking.controller';
import { createOfferSchema, createDirectBookingSchema } from '@validators/booking.validator';
import { AuthRequest } from '@app-types/index';
import { Response, NextFunction } from 'express';

// ---------------------------------------------------------------------------
// Helper â€” bind controller method and narrow types for Express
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
 * POST /api/v1/bookings/direct
 * User books a specific chef directly at the platform-fixed price.
 * Role: USER only.
 */
router.post(
  '/direct',
  ...(requireUser as RequestHandler[]),
  validate(createDirectBookingSchema),
  handler(bookingController.createDirectBooking.bind(bookingController)),
);

/**
 * POST /api/v1/bookings/offer
 * Submit a price offer for an open cooking request.
 * Role: CHEF only.
 */
router.post(
  '/offer',
  ...(requireChef as RequestHandler[]),
  validate(createOfferSchema),
  handler(bookingController.createOffer.bind(bookingController)),
);

/**
 * GET /api/v1/bookings
 * List all bookings across the platform.
 * Role: ADMIN only.
 */
router.get(
  '/',
  ...(requireAdmin as RequestHandler[]),
  handler(bookingController.getAll.bind(bookingController)),
);

/**
 * GET /api/v1/bookings/my
 * List the caller's bookings.
 * - USER: bookings where they are the customer.
 * - CHEF: bookings where they are the assigned chef.
 * - ADMIN: redirected to GET / for the full list.
 * Must be declared before /:id to prevent route shadowing.
 */
router.get(
  '/my',
  authenticate as RequestHandler,
  handler(bookingController.getMine.bind(bookingController)),
);

/**
 * GET /api/v1/bookings/:id
 * Full booking detail.
 * Role: any authenticated â€” access restricted to participants + ADMIN inside the controller.
 */
router.get(
  '/:id',
  authenticate as RequestHandler,
  handler(bookingController.getById.bind(bookingController)),
);

/**
 * POST /api/v1/bookings/:id/accept
 * Chef accepts a PENDING booking request from a customer.
 * Role: CHEF only.
 */
router.post(
  '/:id/accept',
  ...(requireChef as RequestHandler[]),
  handler(bookingController.accept.bind(bookingController)),
);

/**
 * POST /api/v1/bookings/:id/reject
 * Chef declines a PENDING booking request from a customer.
 * Role: CHEF only.
 */
router.post(
  '/:id/reject',
  ...(requireChef as RequestHandler[]),
  handler(bookingController.reject.bind(bookingController)),
);

/**
 * GET /api/v1/bookings/:id/cancellation-preview
 * Refund / penalty that would apply if the booking were cancelled right now.
 * Role: any authenticated participant (USER, CHEF, ADMIN).
 */
router.get(
  '/:id/cancellation-preview',
  authenticate as RequestHandler,
  handler(bookingController.cancellationPreview.bind(bookingController)),
);

/**
 * POST /api/v1/bookings/:id/cancel
 * Cancel a booking.
 * Role: any authenticated participant (USER, CHEF, ADMIN).
 */
router.post(
  '/:id/cancel',
  authenticate as RequestHandler,
  handler(bookingController.cancel.bind(bookingController)),
);

/**
 * POST /api/v1/bookings/:id/start
 * Mark a booking as IN_PROGRESS.
 * Role: CHEF only.
 */
router.post(
  '/:id/start',
  ...(requireChef as RequestHandler[]),
  handler(bookingController.start.bind(bookingController)),
);

/**
 * POST /api/v1/bookings/:id/complete
 * Mark a booking as COMPLETED and trigger payment release.
 * Role: CHEF only.
 */
router.post(
  '/:id/complete',
  ...(requireChef as RequestHandler[]),
  handler(bookingController.complete.bind(bookingController)),
);

export default router;
