import { Socket } from 'socket.io';
import { logger } from '@config/logger';
import { chatRepository } from '@repositories/chat.repository';
import { getIO } from '@websocket/index';

// ---------------------------------------------------------------------------
// Payload types
// ---------------------------------------------------------------------------

interface MessageSendPayload {
  bookingId: string;
  receiverId: string;
  message: string;
}

interface AuthenticatedSocketData {
  userId: string;
  role: string;
  email: string;
}

// ---------------------------------------------------------------------------
// registerChatHandlers
// ---------------------------------------------------------------------------

/**
 * Attach chat event listeners to an authenticated socket.
 * Call this from the main socket connection handler.
 *
 * Handled events:
 *   - `message:send`  — persist the message and fan-out to both participants' rooms
 */
export function registerChatHandlers(socket: Socket): void {
  const { userId } = socket.data as AuthenticatedSocketData;

  socket.on('message:send', async (payload: MessageSendPayload) => {
    // -----------------------------------------------------------------------
    // Validate payload shape
    // -----------------------------------------------------------------------
    if (
      !payload ||
      typeof payload.bookingId !== 'string' ||
      typeof payload.receiverId !== 'string' ||
      typeof payload.message !== 'string' ||
      payload.message.trim().length === 0
    ) {
      socket.emit('message:error', { message: 'Invalid message payload' });
      return;
    }

    const trimmed = payload.message.trim();
    if (trimmed.length > 2000) {
      socket.emit('message:error', { message: 'Message exceeds 2000 character limit' });
      return;
    }

    try {
      // Persist to database
      const saved = await chatRepository.saveMessage({
        bookingId: payload.bookingId,
        senderId: userId,
        receiverId: payload.receiverId,
        message: trimmed,
      });

      const outgoing = {
        id: saved.id,
        bookingId: saved.bookingId,
        senderId: saved.senderId,
        receiverId: saved.receiverId,
        message: saved.message,
        seen: saved.seen,
        createdAt: saved.createdAt.toISOString(),
      };

      const io = getIO();

      // Deliver to recipient's personal room
      io.to(`user:${payload.receiverId}`).emit('message:receive', outgoing);

      // Echo back to the sender (confirms delivery and allows multi-device sync)
      io.to(`user:${userId}`).emit('message:receive', outgoing);

      logger.debug('[ChatHandler] message:send persisted and delivered', {
        messageId: saved.id,
        bookingId: payload.bookingId,
        from: userId,
        to: payload.receiverId,
      });
    } catch (err) {
      logger.error('[ChatHandler] Failed to save/emit message', {
        error: err,
        bookingId: payload.bookingId,
        senderId: userId,
      });
      socket.emit('message:error', { message: 'Failed to send message. Please try again.' });
    }
  });
}
