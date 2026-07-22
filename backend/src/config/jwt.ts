import crypto from 'crypto';
import jwt, { SignOptions, JsonWebTokenError, TokenExpiredError } from 'jsonwebtoken';
import { config } from './env';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface JwtPayload {
  userId: string;
  role: string;
  email: string;
  jti?: string;
  iat?: number;
  exp?: number;
}

// Payload supplied by callers — iat/exp are added by the library
type SignPayload = Omit<JwtPayload, 'iat' | 'exp'>;

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

function sign(payload: SignPayload, secret: string, options: SignOptions): string {
  return jwt.sign(payload, secret, options);
}

function verify(token: string, secret: string, label: string): JwtPayload {
  try {
    const decoded = jwt.verify(token, secret) as JwtPayload;
    return decoded;
  } catch (err) {
    if (err instanceof TokenExpiredError) {
      throw new Error(`${label} token has expired`);
    }
    if (err instanceof JsonWebTokenError) {
      throw new Error(`Invalid ${label} token: ${err.message}`);
    }
    throw err;
  }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Generate a short-lived access token (default 15 m).
 * Carry this in the `Authorization: Bearer <token>` header or an HTTP-only cookie.
 */
export function generateAccessToken(payload: SignPayload): string {
  return sign(payload, config.JWT_ACCESS_SECRET, {
    expiresIn: config.JWT_ACCESS_EXPIRES_IN,
    issuer: 'chefondemand-api',
    audience: 'chefondemand-client',
  } as SignOptions);
}

/**
 * Generate a long-lived refresh token (default 7 d).
 * Store the token hash in the `refresh_tokens` table; do not issue a new
 * access token unless the DB record exists and has not been revoked.
 *
 * Includes a random `jti` claim so two refresh tokens issued for the same
 * user within the same second (identical payload + second-precision `iat`)
 * are never byte-identical — without it, a rapid second login would produce
 * the exact same token string and violate the DB's unique constraint on it.
 */
export function generateRefreshToken(payload: SignPayload): string {
  return sign({ ...payload, jti: crypto.randomUUID() }, config.JWT_REFRESH_SECRET, {
    expiresIn: config.JWT_REFRESH_EXPIRES_IN,
    issuer: 'chefondemand-api',
    audience: 'chefondemand-client',
  } as SignOptions);
}

/**
 * Verify and decode an access token.
 * @throws An error with a descriptive message on expiry or tampering.
 */
export function verifyAccessToken(token: string): JwtPayload {
  return verify(token, config.JWT_ACCESS_SECRET, 'access');
}

/**
 * Verify and decode a refresh token.
 * @throws An error with a descriptive message on expiry or tampering.
 */
export function verifyRefreshToken(token: string): JwtPayload {
  return verify(token, config.JWT_REFRESH_SECRET, 'refresh');
}
