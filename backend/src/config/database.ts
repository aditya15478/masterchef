import { PrismaClient } from '@prisma/client';
import { config } from './env';

const createPrismaClient = (): PrismaClient => {
  const isDev = config.NODE_ENV === 'development';

  const client = new PrismaClient({
    log: isDev
      ? [
          { emit: 'event', level: 'query' },
          { emit: 'event', level: 'info' },
          { emit: 'event', level: 'warn' },
          { emit: 'event', level: 'error' },
        ]
      : [
          { emit: 'event', level: 'warn' },
          { emit: 'event', level: 'error' },
        ],
  });

  if (isDev) {
    // Lazy import to avoid circular dependency; logger may not be configured yet
    client.$on('query', (e) => {
      // eslint-disable-next-line no-console
      console.debug(`[Prisma Query] ${e.query} — params: ${e.params} (${e.duration}ms)`);
    });

    client.$on('info', (e) => {
      // eslint-disable-next-line no-console
      console.info(`[Prisma Info] ${e.message}`);
    });
  }

  client.$on('warn', (e) => {
    // eslint-disable-next-line no-console
    console.warn(`[Prisma Warn] ${e.message}`);
  });

  client.$on('error', (e) => {
    // eslint-disable-next-line no-console
    console.error(`[Prisma Error] ${e.message}`);
  });

  return client;
};

// Singleton: reuse across hot-reloads in development
declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

export const prisma: PrismaClient =
  global.__prisma ?? createPrismaClient();

if (config.NODE_ENV !== 'production') {
  global.__prisma = prisma;
}

/**
 * Call once at application startup to verify the DB connection.
 * The server should not accept traffic until this resolves.
 */
export async function connectDatabase(): Promise<void> {
  await prisma.$connect();
}

/**
 * Call during graceful shutdown. Waits for all in-flight queries to settle
 * before closing the connection pool.
 */
export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
}
