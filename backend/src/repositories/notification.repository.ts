import { Notification, NotificationType, Prisma } from '@prisma/client';
import { prisma } from '@config/database';
import { PaginationParams, PaginatedResult } from '@app-types/index';
import { getPrismaSkipTake, buildPaginatedResult } from '@utils/pagination.util';

// ---------------------------------------------------------------------------
// Input types
// ---------------------------------------------------------------------------

export interface CreateNotificationInput {
  userId: string;
  type: NotificationType;
  message: string;
}

// ---------------------------------------------------------------------------
// NotificationRepository
// ---------------------------------------------------------------------------

export class NotificationRepository {
  /**
   * Persist a new notification.
   */
  async create(data: CreateNotificationInput): Promise<Notification> {
    return prisma.notification.create({
      data: {
        userId: data.userId,
        type: data.type,
        message: data.message,
        isRead: false,
      },
    });
  }

  /**
   * Paginated notifications for a user, newest first.
   */
  async findByUser(
    userId: string,
    params: PaginationParams,
  ): Promise<PaginatedResult<Notification>> {
    const { skip, take } = getPrismaSkipTake(params);

    const where: Prisma.NotificationWhereInput = { userId };

    const [data, total] = await prisma.$transaction([
      prisma.notification.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.notification.count({ where }),
    ]);

    return buildPaginatedResult(data, total, params);
  }

  /**
   * Mark a single notification as read.
   */
  async markRead(id: string): Promise<Notification> {
    return prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });
  }

  /**
   * Mark all of a user's notifications as read.
   */
  async markAllRead(userId: string): Promise<void> {
    await prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
  }

  /**
   * Count unread notifications for a user.
   */
  async getUnreadCount(userId: string): Promise<number> {
    return prisma.notification.count({
      where: { userId, isRead: false },
    });
  }
}

export const notificationRepository = new NotificationRepository();
