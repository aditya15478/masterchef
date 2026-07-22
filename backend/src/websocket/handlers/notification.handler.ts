import { Notification } from '@prisma/client';
import { logger } from '@config/logger';
import { getIO } from '@websocket/index';

// ---------------------------------------------------------------------------
// Notification payload shape emitted over the wire
// ---------------------------------------------------------------------------

export interface NotificationPayload {
  id: string;
  type: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// emitNotification
// ---------------------------------------------------------------------------

/**
 * Push a real-time notification to a specific user's personal Socket.io room.
 *
 * This function is intentionally fire-and-forget: it never throws. Errors are
 * logged but do not propagate — the caller (event handler, service, etc.) should
 * not depend on socket delivery for correctness; the notification is already
 * persisted in the database before this is called.
 *
 * @param userId       Target user's UUID
 * @param notification The Prisma Notification record (or a subset of it)
 */
export function emitNotification(
  userId: string,
  notification: Pick<Notification, 'id' | 'type' | 'message' | 'isRead' | 'createdAt'>,
): void {
  try {
    const io = getIO();

    const payload: NotificationPayload = {
      id: notification.id,
      type: notification.type,
      message: notification.message,
      isRead: notification.isRead,
      createdAt: notification.createdAt.toISOString(),
    };

    io.to(`user:${userId}`).emit('notification:new', payload);

    logger.debug('[NotificationHandler] Notification emitted', {
      userId,
      notificationId: notification.id,
      type: notification.type,
    });
  } catch (err) {
    // Socket.io server may not be initialised during tests or early startup
    logger.warn('[NotificationHandler] Could not emit notification (socket not ready?)', {
      userId,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}
