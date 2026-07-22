import { Request, Response, NextFunction } from 'express';
import { AuthRequest } from '@app-types/index';
import { chatService } from '@services/chat.service';
import { successResponse, paginatedResponse } from '@utils/response.util';
import { getPaginationParams } from '@utils/pagination.util';
import { SUCCESS_MESSAGES, HTTP_STATUS } from '@constants/index';

// ---------------------------------------------------------------------------
// ChatController
// ---------------------------------------------------------------------------

export class ChatController {
  /**
   * GET /api/v1/chat/booking/:id
   * Authenticated â€” paginated message history for a booking.
   */
  async getMessages(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthRequest).user;
      const { id: bookingId } = req.params as { id: string };
      const params = getPaginationParams(req.query as Record<string, string>);

      const result = await chatService.getMessages(bookingId, userId, params);

      paginatedResponse(res, result, SUCCESS_MESSAGES.MESSAGES_FETCHED);
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/v1/chat/booking/:id
   * Authenticated â€” send a message in a booking conversation.
   */
  async sendMessage(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthRequest).user;
      const { id: bookingId } = req.params as { id: string };
      const { receiverId, message } = req.body as {
        receiverId: string;
        message: string;
      };

      const saved = await chatService.send(userId, receiverId, bookingId, message);

      successResponse(res, saved, SUCCESS_MESSAGES.MESSAGE_SENT, HTTP_STATUS.CREATED);
    } catch (err) {
      next(err);
    }
  }

  /**
   * PATCH /api/v1/chat/booking/:id/read
   * Authenticated â€” mark all messages in a booking as read.
   */
  async markRead(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthRequest).user;
      const { id: bookingId } = req.params as { id: string };

      await chatService.markRead(bookingId, userId);

      successResponse(res, null, 'Messages marked as read');
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/v1/chat/conversations
   * Authenticated — one entry per confirmed booking the user participates in.
   */
  async getConversations(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthRequest).user;
      const conversations = await chatService.getConversations(userId);
      successResponse(res, conversations, 'Conversations fetched');
    } catch (err) {
      next(err);
    }
  }
}

export const chatController = new ChatController();
