import { Server as HttpServer } from 'http';
import { Server as SocketServer, Socket } from 'socket.io';
import { isOriginAllowed } from '@config/cors';
import { logger } from '@config/logger';
import { verifyAccessToken } from '@config/jwt';
import { registerChatHandlers } from '@websocket/handlers/chat.handler';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface AuthenticatedSocket extends Socket {
  data: {
    userId: string;
    role: string;
    email: string;
  };
}

// ---------------------------------------------------------------------------
// Singleton reference
// ---------------------------------------------------------------------------

let io: SocketServer | null = null;

// ---------------------------------------------------------------------------
// Initialise Socket.io server
// ---------------------------------------------------------------------------

/**
 * Attach a Socket.io server to the given HTTP server.
 * Must be called once after the HTTP server is created.
 */
export function initSocketServer(httpServer: HttpServer): SocketServer {
  if (io) {
    logger.warn('[WebSocket] initSocketServer called more than once — returning existing instance');
    return io;
  }

  io = new SocketServer(httpServer, {
    cors: {
      origin: (origin, callback) =>
        callback(null, !origin || isOriginAllowed(origin)),
      methods: ['GET', 'POST'],
      credentials: true,
    },
    // Prefer WebSocket; fall back to long-polling for proxied environments
    transports: ['websocket', 'polling'],
    // Disconnect clients that do not send traffic for 60 s
    pingInterval: 25_000,
    pingTimeout: 60_000,
  });

  // -------------------------------------------------------------------------
  // Authentication middleware — validate JWT before allowing connection
  // -------------------------------------------------------------------------

  io.use((socket: Socket, next) => {
    try {
      const token =
        (socket.handshake.auth as { token?: string }).token ??
        (socket.handshake.headers.authorization ?? '').replace(/^Bearer\s+/i, '');

      if (!token) {
        return next(new Error('Authentication token missing'));
      }

      const payload = verifyAccessToken(token);
      (socket as AuthenticatedSocket).data = {
        userId: payload.userId,
        role: payload.role,
        email: payload.email,
      };

      return next();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Authentication failed';
      return next(new Error(message));
    }
  });

  // -------------------------------------------------------------------------
  // Connection handler
  // -------------------------------------------------------------------------

  io.on('connection', (socket: Socket) => {
    const authed = socket as AuthenticatedSocket;
    const { userId, role } = authed.data;

    logger.info('[WebSocket] Client connected', { socketId: socket.id, userId, role });

    // Each user joins a personal room so we can target them by userId
    void socket.join(`user:${userId}`);

    // -----------------------------------------------------------------------
    // Chat events — delegated to dedicated handler
    // -----------------------------------------------------------------------

    registerChatHandlers(socket);

    // -----------------------------------------------------------------------
    // Booking room subscription
    // -----------------------------------------------------------------------

    socket.on('booking:join', (bookingId: string) => {
      void socket.join(`booking:${bookingId}`);
      logger.debug('[WebSocket] booking:join', { socketId: socket.id, bookingId });
    });

    socket.on('booking:leave', (bookingId: string) => {
      void socket.leave(`booking:${bookingId}`);
      logger.debug('[WebSocket] booking:leave', { socketId: socket.id, bookingId });
    });

    // -----------------------------------------------------------------------
    // Disconnect
    // -----------------------------------------------------------------------

    socket.on('disconnect', (reason) => {
      logger.info('[WebSocket] Client disconnected', { socketId: socket.id, userId, reason });
    });

    socket.on('error', (err: Error) => {
      logger.error('[WebSocket] Socket error', { socketId: socket.id, userId, error: err.message });
    });
  });

  logger.info('[WebSocket] Socket.io server initialised');
  return io;
}

// ---------------------------------------------------------------------------
// Accessor — use this outside the initialisation module
// ---------------------------------------------------------------------------

/**
 * Returns the active Socket.io server instance.
 * @throws if called before `initSocketServer`.
 */
export function getIO(): SocketServer {
  if (!io) {
    throw new Error('[WebSocket] Socket.io server has not been initialised. Call initSocketServer first.');
  }
  return io;
}

// ---------------------------------------------------------------------------
// Notification helpers
// ---------------------------------------------------------------------------

/**
 * Emit a notification event to a specific user's personal room.
 */
export function emitToUser(
  userId: string,
  event: string,
  payload: Record<string, unknown>,
): void {
  getIO().to(`user:${userId}`).emit(event, payload);
}

/**
 * Broadcast a booking-level event to everyone in that booking's room.
 */
export function emitToBooking(
  bookingId: string,
  event: string,
  payload: Record<string, unknown>,
): void {
  getIO().to(`booking:${bookingId}`).emit(event, payload);
}
