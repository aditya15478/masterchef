import { Router, Request, Response, NextFunction } from 'express';
import { notificationController } from '@controllers/notification.controller';
import { authenticate } from '@middleware/auth.middleware';

const router = Router();

// All notification routes require authentication
router.use(authenticate);

/**
 * GET /api/v1/notifications/unread-count
 * Must be declared before /:id to prevent route shadowing.
 */
router.get(
  '/unread-count',
  (req: Request, res: Response, next: NextFunction) =>
    notificationController.getUnreadCount(req, res, next),
);

/**
 * PATCH /api/v1/notifications/read-all
 * Must be declared before /:id to prevent route shadowing.
 */
router.patch(
  '/read-all',
  (req: Request, res: Response, next: NextFunction) =>
    notificationController.markAllRead(req, res, next),
);

/**
 * GET /api/v1/notifications
 */
router.get(
  '/',
  (req: Request, res: Response, next: NextFunction) =>
    notificationController.getAll(req, res, next),
);

/**
 * PATCH /api/v1/notifications/:id/read
 */
router.patch(
  '/:id/read',
  (req: Request, res: Response, next: NextFunction) =>
    notificationController.markRead(req, res, next),
);

export default router;
