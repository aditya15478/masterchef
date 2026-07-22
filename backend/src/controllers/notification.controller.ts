import { Request, Response, NextFunction } from 'express';
import { AuthRequest } from '@app-types/index';
import { notificationService } from '@services/notification.service';
import { successResponse, paginatedResponse } from '@utils/response.util';
import { getPaginationParams } from '@utils/pagination.util';
import { SUCCESS_MESSAGES, HTTP_STATUS } from '@constants/index';

// ---------------------------------------------------------------------------
// NotificationController
// ---------------------------------------------------------------------------

export class NotificationController {
  /**
   * GET /api/v1/notifications
   * Authenticated â€” paginated notifications for the current user.
   */
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthRequest).user;
      const params = getPaginationParams(req.query as Record<string, string>);

      const result = await notificationService.getForUser(userId, params);

      paginatedResponse(res, result, SUCCESS_MESSAGES.NOTIFICATIONS_FETCHED);
    } catch (err) {
      next(err);
    }
  }

  /**
   * PATCH /api/v1/notifications/:id/read
   * Authenticated â€” mark a single notification as read.
   */
  async markRead(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthRequest).user;
      const { id } = req.params as { id: string };

      const notification = await notificationService.markRead(id, userId);

      successResponse(res, notification, SUCCESS_MESSAGES.NOTIFICATION_MARKED_READ);
    } catch (err) {
      next(err);
    }
  }

  /**
   * PATCH /api/v1/notifications/read-all
   * Authenticated â€” mark all notifications as read.
   */
  async markAllRead(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthRequest).user;

      await notificationService.markAllRead(userId);

      successResponse(res, null, SUCCESS_MESSAGES.ALL_NOTIFICATIONS_MARKED_READ);
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/v1/notifications/unread-count
   * Authenticated â€” get the count of unread notifications.
   */
  async getUnreadCount(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthRequest).user;
      const count = await notificationService.getUnreadCount(userId);

      successResponse(res, { count }, 'Unread notification count fetched');
    } catch (err) {
      next(err);
    }
  }
}

export const notificationController = new NotificationController();
