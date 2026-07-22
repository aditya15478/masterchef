import { Router, Request, Response, NextFunction } from 'express';
import { adminController } from '@controllers/admin.controller';
import { requireAdmin } from '@middleware/rbac.middleware';
import { validate } from '@middleware/validate.middleware';
import { z } from 'zod';

const router = Router();

// All admin routes are protected — apply requireAdmin to the whole router
router.use(...requireAdmin);

// ---------------------------------------------------------------------------
// Inline validators
// ---------------------------------------------------------------------------

const rejectChefSchema = z.object({
  reason: z.string().min(5, 'Reason must be at least 5 characters').optional(),
});

const suspendUserSchema = z.object({
  reason: z.string().min(5, 'Reason must be at least 5 characters').optional(),
});

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

/**
 * GET /api/v1/admin/stats
 */
router.get(
  '/stats',
  (req: Request, res: Response, next: NextFunction) =>
    adminController.getStats(req, res, next),
);

/**
 * GET /api/v1/admin/pending-approvals
 */
router.get(
  '/pending-approvals',
  (req: Request, res: Response, next: NextFunction) =>
    adminController.getPendingApprovals(req, res, next),
);

/**
 * PATCH /api/v1/admin/chefs/:chefUserId/approve
 */
router.patch(
  '/chefs/:chefUserId/approve',
  (req: Request, res: Response, next: NextFunction) =>
    adminController.approveChef(req, res, next),
);

/**
 * PATCH /api/v1/admin/chefs/:chefUserId/reject
 */
router.patch(
  '/chefs/:chefUserId/reject',
  validate(rejectChefSchema),
  (req: Request, res: Response, next: NextFunction) =>
    adminController.rejectChef(req, res, next),
);

/**
 * PATCH /api/v1/admin/users/:userId/suspend
 */
router.patch(
  '/users/:userId/suspend',
  validate(suspendUserSchema),
  (req: Request, res: Response, next: NextFunction) =>
    adminController.suspendUser(req, res, next),
);

/**
 * PATCH /api/v1/admin/users/:userId/unsuspend
 */
router.patch(
  '/users/:userId/unsuspend',
  (req: Request, res: Response, next: NextFunction) =>
    adminController.unsuspendUser(req, res, next),
);

/**
 * GET /api/v1/admin/revenue?period=12
 */
router.get(
  '/revenue',
  (req: Request, res: Response, next: NextFunction) =>
    adminController.getRevenue(req, res, next),
);

/**
 * GET /api/v1/admin/transactions
 */
router.get(
  '/transactions',
  (req: Request, res: Response, next: NextFunction) =>
    adminController.getTransactions(req, res, next),
);

/**
 * GET /api/v1/admin/chefs/pending
 * Alias for /pending-approvals
 */
router.get(
  '/chefs/pending',
  (req: Request, res: Response, next: NextFunction) =>
    adminController.getPendingApprovals(req, res, next),
);

/**
 * GET /api/v1/admin/bookings/recent
 */
router.get(
  '/bookings/recent',
  (req: Request, res: Response, next: NextFunction) =>
    adminController.getRecentBookings(req, res, next),
);

/**
 * GET /api/v1/admin/activity
 */
router.get(
  '/activity',
  (req: Request, res: Response, next: NextFunction) =>
    adminController.getActivityFeed(req, res, next),
);

/**
 * GET /api/v1/admin/payments
 * Alias for /transactions
 */
router.get(
  '/payments',
  (req: Request, res: Response, next: NextFunction) =>
    adminController.getTransactions(req, res, next),
);

export default router;
