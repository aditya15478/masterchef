import { CronJob } from 'cron';
import { prisma } from '@config/database';
import { logger } from '@config/logger';

// ---------------------------------------------------------------------------
// Cron job: purge expired refresh tokens
// ---------------------------------------------------------------------------

/**
 * Runs at midnight every day (server local time).
 * Deletes all refresh token records whose `expiresAt` timestamp has passed.
 *
 * This is a housekeeping job — expired tokens are already functionally revoked
 * by the JWT verification layer, but leaving them in the database wastes space
 * and slows index scans over time.
 */
const purgeExpiredRefreshTokensJob = new CronJob(
  '0 0 * * *', // At midnight every day
  async () => {
    logger.info('[Cron] purgeExpiredRefreshTokens: starting');
    try {
      const result = await prisma.refreshToken.deleteMany({
        where: {
          expiresAt: { lt: new Date() },
        },
      });

      logger.info('[Cron] purgeExpiredRefreshTokens: completed', {
        deletedCount: result.count,
      });
    } catch (err) {
      logger.error('[Cron] purgeExpiredRefreshTokens: error', { error: err });
    }
  },
  null,   // onComplete
  false,  // start immediately — we start it via startCronJobs()
  'UTC',
);

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Start all registered cron jobs.
 * Call this once during application startup, after the database is ready.
 */
export function startCronJobs(): void {
  purgeExpiredRefreshTokensJob.start();
  logger.info('[Cron] All cron jobs started');
}

/**
 * Stop all cron jobs gracefully.
 * Useful for test teardown and graceful shutdown handlers.
 */
export function stopCronJobs(): void {
  purgeExpiredRefreshTokensJob.stop();
  logger.info('[Cron] All cron jobs stopped');
}
