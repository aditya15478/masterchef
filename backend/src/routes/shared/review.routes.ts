import { Router, Request, Response, NextFunction } from 'express';
import { reviewController } from '@controllers/review.controller';
import { authenticate } from '@middleware/auth.middleware';
import { requireUser } from '@middleware/rbac.middleware';
import { validate } from '@middleware/validate.middleware';
import { createReviewSchema } from '@validators/review.validator';

const router = Router();

/**
 * POST /api/v1/reviews
 * USER only — submit a review for a completed booking.
 */
router.post(
  '/',
  ...requireUser,
  validate(createReviewSchema),
  (req: Request, res: Response, next: NextFunction) =>
    reviewController.create(req, res, next),
);

/**
 * GET /api/v1/reviews/chef/:chefUserId
 * Public — paginated reviews for a specific chef.
 */
router.get(
  '/chef/:chefUserId',
  (req: Request, res: Response, next: NextFunction) =>
    reviewController.getForChef(req, res, next),
);

/**
 * GET /api/v1/reviews/:id
 * Authenticated — get a single review.
 */
router.get(
  '/:id',
  authenticate,
  (req: Request, res: Response, next: NextFunction) =>
    reviewController.getById(req, res, next),
);

/**
 * DELETE /api/v1/reviews/:id
 * Authenticated — reviewer or ADMIN can delete.
 */
router.delete(
  '/:id',
  authenticate,
  (req: Request, res: Response, next: NextFunction) =>
    reviewController.deleteReview(req, res, next),
);

export default router;
