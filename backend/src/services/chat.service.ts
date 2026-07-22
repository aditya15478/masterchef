import { ChatMessage } from '@prisma/client';
import { prisma } from '@config/database';
import { logger } from '@config/logger';
import { chatRepository, ConversationSummary } from '@repositories/chat.repository';
import { PaginationParams, PaginatedResult } from '@app-types/index';
import { emitToUser } from '@websocket/index';

// ---------------------------------------------------------------------------
// ChatService
// ---------------------------------------------------------------------------

export class ChatService {
  /**
   * Send a message within a booking conversation.
   * Guards:
   *   - The booking must exist.
   *   - The sender must be a participant (user or chef).
   *   - The receiver is the other participant.
   */
  async send(
    senderId: string,
    receiverId: string,
    bookingId: string,
    message: string,
  ): Promise<ChatMessage> {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      select: { id: true, userId: true, chefId: true, bookingStatus: true },
    });

    if (!booking) {
      throw Object.assign(new Error('Booking not found'), { statusCode: 404 });
    }

    // Verify sender is a participant
    const isParticipant =
      booking.userId === senderId || booking.chefId === senderId;
    if (!isParticipant) {
      throw Object.assign(new Error('You are not a participant in this booking'), {
        statusCode: 403,
      });
    }

    // Verify receiver is the other participant
    const expectedReceiverId =
      booking.userId === senderId ? booking.chefId : booking.userId;
    if (receiverId !== expectedReceiverId) {
      throw Object.assign(new Error('Invalid receiver for this booking'), { statusCode: 400 });
    }

    const saved = await chatRepository.saveMessage({
      bookingId,
      senderId,
      receiverId,
      message: message.trim(),
    });

    // Real-time delivery via Socket.io â€” fire-and-forget
    try {
      emitToUser(receiverId, 'chat:receive', {
        id: saved.id,
        bookingId: saved.bookingId,
        senderId: saved.senderId,
        message: saved.message,
        createdAt: saved.createdAt.toISOString(),
      });
    } catch (err) {
      logger.warn('[ChatService] Socket emit failed (receiver may be offline)', {
        receiverId,
        error: err,
      });
    }

    return saved;
  }

  /**
   * Retrieve paginated message history for a booking.
   * The requesting user must be a participant.
   */
  async getMessages(
    bookingId: string,
    userId: string,
    params: PaginationParams,
  ): Promise<PaginatedResult<ChatMessage>> {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      select: { userId: true, chefId: true },
    });

    if (!booking) {
      throw Object.assign(new Error('Booking not found'), { statusCode: 404 });
    }

    const isParticipant = booking.userId === userId || booking.chefId === userId;
    if (!isParticipant) {
      throw Object.assign(new Error('You are not a participant in this booking'), {
        statusCode: 403,
      });
    }

    return chatRepository.getByBooking(bookingId, params);
  }

  /**
   * Mark all messages in a booking as read for the given user.
   */
  async markRead(bookingId: string, userId: string): Promise<void> {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      select: { userId: true, chefId: true },
    });

    if (!booking) {
      throw Object.assign(new Error('Booking not found'), { statusCode: 404 });
    }

    const isParticipant = booking.userId === userId || booking.chefId === userId;
    if (!isParticipant) {
      throw Object.assign(new Error('You are not a participant in this booking'), {
        statusCode: 403,
      });
    }

    await chatRepository.markRead(bookingId, userId);
  }

  /**
   * List the user's conversations (one per confirmed booking), newest first.
   */
  async getConversations(userId: string): Promise<ConversationSummary[]> {
    return chatRepository.getConversations(userId);
  }
}

export const chatService = new ChatService();
