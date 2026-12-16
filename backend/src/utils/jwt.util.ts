import { Response } from 'express';
import {
  generateAccessToken,
  generateRefreshToken,
} from '@config/jwt';
import { JwtPayload, TokenPair } from '@app-types/index';
import { config } from '@config/env';
import { COOKIE_NAMES } from '@constants/index';

// ---------------------------------------------------------------------------
// Cookie configuration helpers
// ---------------------------------------------------------------------------

/** Milliseconds in one minute */
const MS_PER_MINUTE = 60_000;

/** Milliseconds in one day */
const MS_PER_DAY = 86_400_000;

/**
 * Parse a duration string like "15m" or "7d" into milliseconds.
 * Supports 's' (seconds), 'm' (minutes), 'h' (hours), 'd' (days).
 */
function parseDurationMs(duration: string): number {
  const match = duration.match(/^(\d+)([smhd])$/);
  if (!match) {
    throw new Error(`Invalid JWT duration format: "${duration}"`);
  }

  const value = parseInt(match[1], 10);
  switch (match[2]) {
    case 's':
      return value * 1_000;
    case 'm':
      return value * MS_PER_MINUTE;
    case 'h':
      return value * MS_PER_MINUTE * 60;
    case 'd':
      return value * MS_PER_DAY;
    default:
      throw new Error(`Unknown duration unit: "${match[2]}"`);
  }
}

// ---------------------------------------------------------------------------
// Token generation
// ---------------------------------------------------------------------------

/**
 * Generate a matched access + refresh token pair from a JWT payload.
 *
 * The payload intentionally excludes `iat` and `exp` â€” those are stamped
 * by the signing library.
 *
 * @param payload Core claims: userId, role, email
 * @returns Object containing `accessToken` and `refreshToken`
 */
export function generateTokenPair(
  payload: Omit<JwtPayload, 'iat' | 'exp'>,
): TokenPair {
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);
  return { accessToken, refreshToken };
}

// ---------------------------------------------------------------------------
// Cookie management
// ---------------------------------------------------------------------------

function cookieSameSite(): 'strict' | 'lax' | 'none' {
  return config.COOKIE_SAMESITE ?? (config.NODE_ENV === 'production' ? 'none' : 'strict');
}

/**
 * Set the access and refresh tokens as HTTP-only, Secure, SameSite=Strict
 * cookies on the response.
 *
 * Access token cookie max-age matches JWT_ACCESS_EXPIRES_IN.
 * Refresh token cookie max-age matches JWT_REFRESH_EXPIRES_IN.
 *
 * @param res          Express Response object
 * @param accessToken  Signed JWT access token string
 * @param refreshToken Signed JWT refresh token string
 */
export function setTokenCookies(
  res: Response,
  accessToken: string,
  refreshToken: string,
): void {
  const isProduction = config.NODE_ENV === 'production';

  const accessMaxAgeMs = parseDurationMs(config.JWT_ACCESS_EXPIRES_IN);
  const refreshMaxAgeMs = parseDurationMs(config.JWT_REFRESH_EXPIRES_IN);

  res.cookie(COOKIE_NAMES.ACCESS_TOKEN, accessToken, {
    httpOnly: true,
    secure: isProduction || cookieSameSite() === 'none',
    sameSite: cookieSameSite(),
    maxAge: accessMaxAgeMs,
    path: '/',
  });

  res.cookie(COOKIE_NAMES.REFRESH_TOKEN, refreshToken, {
    httpOnly: true,
    secure: isProduction || cookieSameSite() === 'none',
    sameSite: cookieSameSite(),
    maxAge: refreshMaxAgeMs,
    // Scope the refresh cookie to the refresh endpoint only to limit exposure
    path: '/api/v1/auth/refresh-token',
  });
}

/**
 * Clear both the access and refresh token cookies.
 * Called on logout or when tokens are revoked.
 *
 * @param res Express Response object
 */
export function clearTokenCookies(res: Response): void {
  const isProduction = config.NODE_ENV === 'production';

  const cookieOptions = {
    httpOnly: true,
    secure: isProduction || cookieSameSite() === 'none',
    sameSite: cookieSameSite(),
  };

  res.clearCookie(COOKIE_NAMES.ACCESS_TOKEN, {
    ...cookieOptions,
    path: '/',
  });

  res.clearCookie(COOKIE_NAMES.REFRESH_TOKEN, {
    ...cookieOptions,
    path: '/api/v1/auth/refresh-token',
  });
}
