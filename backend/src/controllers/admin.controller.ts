import { Request, Response, NextFunction } from 'express';
import { adminService } from '@services/admin.service';
import { successResponse, paginatedResponse } from '@utils/response.util';
import { getPaginationParams } from '@utils/pagination.util';
import { SUCCESS_MESSAGES, HTTP_STATUS } from '@constants/index';
import { PaymentStatus, PaymentMethod } from '@prisma/client';

// ---------------------------------------------------------------------------
// AdminController
// ---------------------------------------------------------------------------

export class AdminController {
  /**
   * GET /api/v1/admin/stats
   * ADMIN — aggregated dashboard statistics.
   */
  async getStats(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const stats = await adminService.getStats();
      successResponse(res, stats, SUCCESS_MESSAGES.DASHBOARD_STATS_FETCHED);
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/v1/admin/pending-approvals
   * ADMIN — list chef profiles awaiting approval.
   */
  async getPendingApprovals(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const pending = await adminService.getPending();
      successResponse(res, pending, 'Pending approvals fetched');
    } catch (err) {
      next(err);
    }
  }

  /**
   * PATCH /api/v1/admin/chefs/:chefUserId/approve
   * ADMIN — approve a chef account.
   */
  async approveChef(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { chefUserId } = req.params as { chefUserId: string };
      await adminService.approveChef(chefUserId);
      successResponse(res, null, 'Chef approved successfully');
    } catch (err) {
      next(err);
    }
  }

  /**
   * PATCH /api/v1/admin/chefs/:chefUserId/reject
   * ADMIN — reject a chef account.
   */
  async rejectChef(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { chefUserId } = req.params as { chefUserId: string };
      const { reason } = req.body as { reason?: string };
      await adminService.rejectChef(chefUserId, reason ?? 'Application did not meet requirements');
      successResponse(res, null, 'Chef application rejected');
    } catch (err) {
      next(err);
    }
  }

  /**
   * PATCH /api/v1/admin/users/:userId/suspend
   * ADMIN — suspend a user account.
   */
  async suspendUser(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = req.params as { userId: string };
      const { reason } = req.body as { reason?: string };
      const user = await adminService.suspendUser(userId, reason ?? 'Policy violation');
      successResponse(res, user, 'User suspended successfully');
    } catch (err) {
      next(err);
    }
  }

  /**
   * PATCH /api/v1/admin/users/:userId/unsuspend
   * ADMIN — reinstate a suspended user.
   */
  async unsuspendUser(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = req.params as { userId: string };
      const user = await adminService.unsuspendUser(userId);
      successResponse(res, user, 'User reinstated successfully');
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/v1/admin/revenue
   * ADMIN — monthly revenue breakdown.
   */
  async getRevenue(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const period = parseInt((req.query['period'] as string) ?? '12', 10);
      const safeMonths = Number.isFinite(period) && period > 0 ? Math.min(period, 36) : 12;
      const revenue = await adminService.getRevenue(safeMonths);
      successResponse(res, revenue, 'Revenue data fetched');
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/v1/admin/transactions
   * ADMIN — paginated list of all payment transactions.
   */
  async getTransactions(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const params = getPaginationParams(req.query as Record<string, string>);
      const status = req.query['status'] as PaymentStatus | undefined;
      const paymentMethod = req.query['paymentMethod'] as PaymentMethod | undefined;

      const result = await adminService.getTransactions({ ...params, status, paymentMethod });
      paginatedResponse(res, result, 'Transactions fetched');
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/v1/admin/recent-bookings
   * ADMIN — recent bookings up to an optional limit.
   */
  async getRecentBookings(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const rawLimit = req.query['limit'] as string | undefined;
      const limit = rawLimit !== undefined ? parseInt(rawLimit, 10) : undefined;
      const bookings = await adminService.getRecentBookings(limit);
      successResponse(res, bookings, 'Recent bookings fetched');
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/v1/admin/activity-feed
   * ADMIN — paginated activity feed.
   */
  async getActivityFeed(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const params = getPaginationParams(req.query as Record<string, string>);
      const result = await adminService.getActivityFeed(params);
      res.json({ success: true, data: result.data, total: result.total, page: result.page, limit: result.limit, totalPages: result.totalPages });
    } catch (err) {
      next(err);
    }
  }
}

export const adminController = new AdminController();
