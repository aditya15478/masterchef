import Redis from 'ioredis';
import { config } from './env';

const MAX_RETRIES = config.NODE_ENV === 'production' ? 10 : 3;

// ---------------------------------------------------------------------------
// Client singleton
// ---------------------------------------------------------------------------

const createRedisClient = (): Redis => {
  const client = new Redis(config.REDIS_URL as string, {
    // Retry with exponential back-off, cap at 30 s, give up after 10 attempts
    retryStrategy(times) {
      if (times > MAX_RETRIES) {
        // eslint-disable-next-line no-console
        console.error('[Redis] Maximum reconnection attempts reached. Giving up.');
        return null; // stop retrying
      }
      const delay = Math.min(times * 200, 30_000);
      // eslint-disable-next-line no-console
      console.warn(`[Redis] Reconnecting in ${delay}ms (attempt ${times})…`);
      return delay;
    },
    // Keep-alive so idle connections aren't dropped by cloud firewalls
    keepAlive: 10_000,
    // Surface connection errors as events rather than throwing
    lazyConnect: false,
    enableReadyCheck: true,
    maxRetriesPerRequest: 3,
  });

  client.on('connect', () => {
    // eslint-disable-next-line no-console
    console.info('[Redis] Connection established.');
  });

  client.on('ready', () => {
    // eslint-disable-next-line no-console
    console.info('[Redis] Client ready.');
  });

  client.on('error', (err: Error) => {
    // eslint-disable-next-line no-console
    console.error('[Redis] Client error:', err.message);
  });

  client.on('close', () => {
    // eslint-disable-next-line no-console
    console.warn('[Redis] Connection closed.');
  });

  client.on('reconnecting', () => {
    // eslint-disable-next-line no-console
    console.warn('[Redis] Reconnecting…');
  });

  client.on('end', () => {
    // eslint-disable-next-line no-console
    console.warn('[Redis] Connection ended. No further reconnection attempts will be made.');
  });

  return client;
};

// Singleton — reuse across hot-reloads in development
declare global {
  // eslint-disable-next-line no-var
  var __redis: Redis | undefined;
}

// `null` when REDIS_ENABLED=false (an in-process memory store is used instead).
export const redis: Redis | null = config.REDIS_ENABLED
  ? (global.__redis ?? createRedisClient())
  : null;

if (redis && config.NODE_ENV !== 'production') {
  global.__redis = redis;
}

// ---------------------------------------------------------------------------
// In-memory fallback (used only when REDIS_ENABLED=false)
// Single-process only: fine for one server instance, not for several.
// ---------------------------------------------------------------------------

const memory = new Map<string, { value: string; expiresAt: number | null }>();
const MEMORY_MAX_ENTRIES = 10_000;

function memoryGet(key: string): string | null {
  const entry = memory.get(key);
  if (!entry) return null;
  if (entry.expiresAt !== null && entry.expiresAt <= Date.now()) {
    memory.delete(key);
    return null;
  }
  return entry.value;
}

function memorySet(key: string, value: string, ttlSeconds?: number): void {
  if (memory.size >= MEMORY_MAX_ENTRIES) {
    const now = Date.now();
    for (const [k, v] of memory) {
      if (v.expiresAt !== null && v.expiresAt <= now) memory.delete(k);
    }
    if (memory.size >= MEMORY_MAX_ENTRIES) {
      const oldest = memory.keys().next().value;
      if (oldest !== undefined) memory.delete(oldest);
    }
  }
  memory.set(key, {
    value,
    expiresAt: ttlSeconds && ttlSeconds > 0 ? Date.now() + ttlSeconds * 1000 : null,
  });
}

// ---------------------------------------------------------------------------
// Helper utilities
// ---------------------------------------------------------------------------

/**
 * Retrieve a cached value.
 *
 * @returns The stored string, or `null` if the key does not exist.
 */
export async function redisGet(key: string): Promise<string | null> {
  if (!redis) return memoryGet(key);
  try {
    return await redis.get(key);
  } catch {
    return null;
  }
}

/**
 * Store a value with an optional TTL.
 *
 * @param key        Cache key.
 * @param value      String value to store (serialise objects before calling).
 * @param ttlSeconds Time-to-live in seconds. Omit to store without expiry.
 */
export async function redisSet(
  key: string,
  value: string,
  ttlSeconds?: number,
): Promise<void> {
  if (!redis) {
    memorySet(key, value, ttlSeconds);
    return;
  }
  try {
    if (ttlSeconds !== undefined && ttlSeconds > 0) {
      await redis.set(key, value, 'EX', ttlSeconds);
    } else {
      await redis.set(key, value);
    }
  } catch {
    // no-op when Redis is unavailable
  }
}

/**
 * Delete one or more keys.
 */
export async function redisDel(key: string): Promise<void> {
  if (!redis) {
    memory.delete(key);
    return;
  }
  try {
    await redis.del(key);
  } catch {
    // no-op when Redis is unavailable
  }
}

/**
 * Check whether a key exists in the cache.
 *
 * @returns `true` if the key exists (regardless of type), `false` otherwise.
 */
export async function redisExists(key: string): Promise<boolean> {
  if (!redis) return memoryGet(key) !== null;
  try {
    const count = await redis.exists(key);
    return count > 0;
  } catch {
    return false;
  }
}
