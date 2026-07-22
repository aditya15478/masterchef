/**
 * ChefOnDemand API — Server entry point
 *
 * Boot order:
 *   1. Load & validate environment variables
 *   2. Initialise logger
 *   3. Connect to PostgreSQL (Prisma)
 *   4. Verify Redis connection
 *   5. Build Express application
 *   6. Create HTTP server
 *   7. Attach Socket.io
 *   8. Start listening
 *   9. Register graceful-shutdown handlers
 */

import 'dotenv/config';

import http from 'http';

// Config modules — must be imported before anything that reads process.env
import { config } from '@config/env';
import { logger } from '@config/logger';
import { connectDatabase, disconnectDatabase, prisma } from '@config/database';
import { redis } from '@config/redis';

// Application factory
import { createApp } from './app';

// WebSocket server initialiser
import { initSocketServer } from '@websocket/index';

// Event listeners
import { registerBookingEventListeners } from '@events/booking.events';
import { registerPaymentEventListeners } from '@events/payment.events';

// Cron jobs
import { startCronJobs, stopCronJobs } from '@cron/index';

// ---------------------------------------------------------------------------
// Boot sequence
// ---------------------------------------------------------------------------

async function bootstrap(): Promise<void> {
  logger.info('='.repeat(60));
  logger.info('[Bootstrap] Starting ChefOnDemand API…');
  logger.info(`[Bootstrap] Environment : ${config.NODE_ENV}`);
  logger.info(`[Bootstrap] Node version: ${process.version}`);

  // -------------------------------------------------------------------------
  // 1. Connect to PostgreSQL
  // -------------------------------------------------------------------------
  try {
    logger.info('[Bootstrap] Connecting to PostgreSQL…');
    await connectDatabase();
    // Quick smoke-test query to confirm the schema is reachable
    await prisma.$queryRaw`SELECT 1`;
    logger.info('[Bootstrap] PostgreSQL connected successfully.');
  } catch (err) {
    logger.error('[Bootstrap] PostgreSQL connection failed:', err);
    process.exit(1);
  }

  // -------------------------------------------------------------------------
  // 2. Verify Redis connection
  // -------------------------------------------------------------------------
  try {
    logger.info('[Bootstrap] Verifying Redis connection…');
    await redis.ping();
    logger.info('[Bootstrap] Redis connected successfully.');
  } catch (err) {
    if (config.NODE_ENV === 'production') {
      logger.error('[Bootstrap] Redis connection failed:', err);
      process.exit(1);
    } else {
      logger.warn('[Bootstrap] Redis unavailable — running without cache (dev mode). Some features (password reset, caching) will not work.');
    }
  }

  // -------------------------------------------------------------------------
  // 3. Build Express application
  // -------------------------------------------------------------------------
  const app = createApp();

  // -------------------------------------------------------------------------
  // 4. Create HTTP server (required to share with Socket.io)
  // -------------------------------------------------------------------------
  const httpServer = http.createServer(app);

  // -------------------------------------------------------------------------
  // 5. Attach Socket.io
  // -------------------------------------------------------------------------
  initSocketServer(httpServer);
  logger.info('[Bootstrap] Socket.io attached to HTTP server.');

  // -------------------------------------------------------------------------
  // 5a. Register domain event listeners
  // -------------------------------------------------------------------------
  registerBookingEventListeners();
  registerPaymentEventListeners();
  logger.info('[Bootstrap] Domain event listeners registered.');

  // -------------------------------------------------------------------------
  // 5b. Start cron jobs
  // -------------------------------------------------------------------------
  startCronJobs();
  logger.info('[Bootstrap] Cron jobs started.');

  // -------------------------------------------------------------------------
  // 6. Start listening
  // -------------------------------------------------------------------------
  const PORT = config.PORT;

  await new Promise<void>((resolve, reject) => {
    httpServer.listen(PORT, () => resolve());
    httpServer.once('error', reject);
  });

  logger.info('='.repeat(60));
  logger.info(`[Bootstrap] Server listening on port ${PORT}`);
  logger.info(`[Bootstrap] API base URL : http://localhost:${PORT}/api`);
  logger.info(`[Bootstrap] Health check : http://localhost:${PORT}/api/health`);
  logger.info('='.repeat(60));

  // -------------------------------------------------------------------------
  // 7. Graceful shutdown handlers
  // -------------------------------------------------------------------------

  let isShuttingDown = false;

  const shutdown = async (signal: string): Promise<void> => {
    if (isShuttingDown) {
      logger.warn(`[Shutdown] Already shutting down — ignoring signal ${signal}`);
      return;
    }
    isShuttingDown = true;

    logger.info(`[Shutdown] Received ${signal}. Beginning graceful shutdown…`);

    // Stop accepting new connections
    httpServer.close((closeErr) => {
      if (closeErr) {
        logger.error('[Shutdown] Error closing HTTP server:', closeErr);
      } else {
        logger.info('[Shutdown] HTTP server closed.');
      }
    });

    // Disconnect from data stores
    try {
      logger.info('[Shutdown] Disconnecting from PostgreSQL…');
      await disconnectDatabase();
      logger.info('[Shutdown] PostgreSQL disconnected.');
    } catch (err) {
      logger.error('[Shutdown] Error disconnecting from PostgreSQL:', err);
    }

    try {
      logger.info('[Shutdown] Quitting Redis…');
      await redis.quit();
      logger.info('[Shutdown] Redis disconnected.');
    } catch (err) {
      logger.error('[Shutdown] Error quitting Redis:', err);
    }

    // Stop cron jobs
    stopCronJobs();

    logger.info('[Shutdown] Graceful shutdown complete. Exiting.');
    process.exit(0);
  };

  // SIGTERM — sent by Docker, Kubernetes, and process managers (PM2, systemd)
  process.on('SIGTERM', () => { void shutdown('SIGTERM'); });

  // SIGINT — Ctrl+C in development
  process.on('SIGINT', () => { void shutdown('SIGINT'); });

  // -------------------------------------------------------------------------
  // 8. Unhandled exception / rejection safety net
  //    These represent programmer errors; log and exit so a process manager
  //    can restart the service in a clean state.
  // -------------------------------------------------------------------------

  process.on('uncaughtException', (err: Error) => {
    logger.error('[Process] Uncaught exception — forcing exit', {
      message: err.message,
      stack: err.stack,
    });
    process.exit(1);
  });

  process.on('unhandledRejection', (reason: unknown) => {
    logger.error('[Process] Unhandled promise rejection — forcing exit', { reason });
    process.exit(1);
  });
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

bootstrap().catch((err: unknown) => {
  // eslint-disable-next-line no-console
  console.error('[Bootstrap] Fatal error during startup:', err);
  process.exit(1);
});
