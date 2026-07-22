import { Notification } from '@prisma/client';
import { logger } from '@config/logger';
import {
  notificationRepository,
  CreateNotificationInput,
} from '@repositories/notification.repository';
import { PaginationParams, PaginatedResult } from '@app-types/index';
import { emitToUser } from '@websocket/index';

// ---------------------------------------------------------------------------
// NotificationService
// ---------------------------------------------------------------------------

export class NotificationService {
  /**
   * Create a notification and push it to the recipient in real-time via Socket.io.
   */
  async create(data: CreateNotificationInput): Promise<Notification> {
    const notification = await notificationRepository.create(data);

    // Real-time push â€” non-blocking
    try {
      emitToUser(data.userId, 'notification:new', {
        id: notification.id,
        type: notification.type,
        message: notification.message,
        isRead: notification.isRead,
        createdAt: notification.createdAt.toISOString(),
      });
    } catch (err) {
      logger.warn('[NotificationService] Socket emit failed for notification', {
        userId: data.userId,
        error: err,
      });
    }

    return notification;
  }

  /**
   * Retrieve paginated notifications for a user.
   */
  async getForUser(
    userId: string,
    params: PaginationParams,
  ): Promise<PaginatedResult<Notification>> {
    return notificationRepository.findByUser(userId, params);
  }

  /**
   * Mark a single notification as read.
   * Throws 404 if the notification does not exist or 403 if it belongs to another user.
   */
  async markRead(id: string, userId: string): Promise<Notification> {
    const existing = await this.findAndAuthorize(id, userId);

    if (existing.isRead) {
      return existing;
    }

    return notificationRepository.markRead(id);
  }

  /**
   * Mark all notifications as read for a user.
   */
  async markAllRead(userId: string): Promise<void> {
    await notificationRepository.markAllRead(userId);
  }

  /**
   * Get the count of unread notifications for a user.
   */
  async getUnreadCount(userId: string): Promise<number> {
    return notificationRepository.getUnreadCount(userId);
  }

  // ---------------------------------------------------------------------------
  // Private helpers
  // ---------------------------------------------------------------------------

  private async findAndAuthorize(id: string, userId: string): Promise<Notification> {
    const { prisma } = await import('@config/database');
    const notification = await prisma.notification.findUnique({ where: { id } });

    if (!notification) {
      throw Object.assign(new Error('Notification not found'), { statusCode: 404 });
    }

    if (notification.userId !== userId) {
      throw Object.assign(new Error('Forbidden: notification does not belong to you'), {
        statusCode: 403,
      });
    }

    return notification;
  }
}

export const notificationService = new NotificationService();
