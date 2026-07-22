import { Request, Response, NextFunction } from 'express';
import { AuthRequest } from '@app-types/index';
import { reviewService } from '@services/review.service';
import { successResponse, paginatedResponse } from '@utils/response.util';
import { getPaginationParams } from '@utils/pagination.util';
import { SUCCESS_MESSAGES, HTTP_STATUS } from '@constants/index';

// ---------------------------------------------------------------------------
// ReviewController
// ---------------------------------------------------------------------------

export class ReviewController {
  /**
   * POST /api/v1/reviews
   * Authenticated USER â€” submit a review for a completed booking.
   */
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthRequest).user;
      const dto = req.body as { bookingId: string; rating: number; comment?: string };

      const review = await reviewService.create(userId, dto);

      successResponse(res, review, SUCCESS_MESSAGES.REVIEW_CREATED, HTTP_STATUS.CREATED);
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/v1/reviews/chef/:chefUserId
   * Public â€” paginated reviews for a chef.
   */
  async getForChef(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { chefUserId } = req.params as { chefUserId: string };
      const params = getPaginationParams(req.query as Record<string, string>);

      const result = await reviewService.getForChef(chefUserId, params);

      paginatedResponse(res, result, SUCCESS_MESSAGES.REVIEWS_FETCHED);
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/v1/reviews/:id
   * Authenticated â€” get a single review by ID.
   */
  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as { id: string };
      const review = await reviewService.getById(id);

      successResponse(res, review, SUCCESS_MESSAGES.REVIEWS_FETCHED);
    } catch (err) {
      next(err);
    }
  }

  /**
   * DELETE /api/v1/reviews/:id
   * Authenticated â€” owner or ADMIN can delete a review.
   */
  async deleteReview(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId, role } = (req as AuthRequest).user;
      const { id } = req.params as { id: string };

      await reviewService.deleteReview(id, userId, role);

      res.status(HTTP_STATUS.NO_CONTENT).send();
    } catch (err) {
      next(err);
    }
  }
}

export const reviewController = new ReviewController();
