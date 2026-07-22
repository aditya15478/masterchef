import { Router, Request, Response, NextFunction } from 'express';
import { chatController } from '@controllers/chat.controller';
import { authenticate } from '@middleware/auth.middleware';
import { validate } from '@middleware/validate.middleware';
import { z } from 'zod';

const router = Router();

// ---------------------------------------------------------------------------
// Inline validator for sending a message
// ---------------------------------------------------------------------------

const sendMessageSchema = z.object({
  receiverId: z.string().uuid('receiverId must be a valid UUID'),
  message: z
    .string()
    .min(1, 'Message cannot be empty')
    .max(2000, 'Message must not exceed 2000 characters'),
});

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

/**
 * GET /api/v1/chat/conversations
 * Authenticated — list of the caller's conversations, newest activity first.
 */
router.get(
  '/conversations',
  authenticate,
  (req: Request, res: Response, next: NextFunction) =>
    chatController.getConversations(req, res, next),
);

/**
 * GET /api/v1/chat/booking/:id
 * Authenticated — paginated message history.
 */
router.get(
  '/booking/:id',
  authenticate,
  (req: Request, res: Response, next: NextFunction) =>
    chatController.getMessages(req, res, next),
);

/**
 * POST /api/v1/chat/booking/:id
 * Authenticated — send a message.
 */
router.post(
  '/booking/:id',
  authenticate,
  validate(sendMessageSchema),
  (req: Request, res: Response, next: NextFunction) =>
    chatController.sendMessage(req, res, next),
);

/**
 * PATCH /api/v1/chat/booking/:id/read
 * Authenticated — mark all messages as read.
 */
router.patch(
  '/booking/:id/read',
  authenticate,
  (req: Request, res: Response, next: NextFunction) =>
    chatController.markRead(req, res, next),
);

export default router;
