import { z } from 'zod';

const envSchema = z.object({
  // Server
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  // Railway injects PORT automatically; set it yourself locally.
  PORT: z.string().regex(/^\d+$/, 'PORT must be a numeric string').transform(Number),

  // Database
  DATABASE_URL: z.string().url('DATABASE_URL must be a valid PostgreSQL connection URL'),

  // Redis: switch with REDIS_ENABLED. When false, an in-process memory store is
  // used instead (fine for a single server instance) and REDIS_URL is ignored.
  REDIS_ENABLED: z
    .string()
    .default('false')
    .transform((v) => v === 'true'),
  REDIS_URL: z.string().optional(),

  // JWT
  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
  JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET must be at least 32 characters'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),

  // Cookie
  COOKIE_SECRET: z.string().min(32, 'COOKIE_SECRET must be at least 32 characters'),

  // CORS
  ALLOWED_ORIGINS: z
    .string()
    .min(1, 'ALLOWED_ORIGINS is required (comma-separated frontend URLs)')
    .transform((val) => val.split(',').map((s) => s.trim())),

  // Cookies: use 'none' when frontend and backend are on different domains
  // (e.g. Vercel + Railway). Defaults to 'none' in production, 'strict' in dev.
  COOKIE_SAMESITE: z.preprocess(
    (v) => (v === '' ? undefined : v),
    z.enum(['strict', 'lax', 'none']).optional(),
  ),

  // Public URL of the frontend (used for links inside emails)
  APP_URL: z.string().url('APP_URL must be the public frontend URL'),

  // Contact address shown in emails
  SUPPORT_EMAIL: z.string().email('SUPPORT_EMAIL must be an email address'),

  // Platform fee (percentage, e.g. "15" = 15%)
  PLATFORM_FEE_PERCENT: z
    .string()
    .regex(/^\d+(\.\d+)?$/, 'PLATFORM_FEE_PERCENT must be a numeric string')
    .transform(Number),

  // Logging
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'http', 'debug']).default('info'),
  LOG_DIR: z.string().default('logs'),
}).refine((env) => !env.REDIS_ENABLED || !!env.REDIS_URL, {
  path: ['REDIS_URL'],
  message: 'REDIS_URL is required when REDIS_ENABLED=true',
});

type EnvSchema = z.infer<typeof envSchema>;

function validateEnv(): EnvSchema {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    const formatted = result.error.errors
      .map((err) => `  [${err.path.join('.')}] ${err.message}`)
      .join('\n');

    throw new Error(
      `\n\nEnvironment validation failed. Fix the following variables:\n\n${formatted}\n\n` +
        `Copy .env.example to .env and fill in the required values.\n`,
    );
  }

  return result.data;
}

export const config = validateEnv();

export type Config = typeof config;
