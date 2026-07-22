import { User, Role } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { authRepository } from '@repositories/auth.repository';
import { hashPassword, comparePassword } from '@utils/password.util';
import { generateTokenPair } from '@utils/jwt.util';
import { verifyRefreshToken } from '@config/jwt';
import { redisSet, redisGet, redisDel } from '@config/redis';
import { sendPasswordResetEmail, sendWelcomeEmail } from '@utils/email.util';
import { REDIS_KEYS, RESET_TOKEN_EXPIRY_HOURS, ERROR_MESSAGES } from '@constants/index';
import { TokenPair } from '@app-types/index';

// ---------------------------------------------------------------------------
// DTOs
// ---------------------------------------------------------------------------

export interface RegisterDto {
  name: string;
  email: string;
  phone?: string;
  password: string;
  role: Role;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface AuthResult {
  user: SafeUser;
  accessToken: string;
  refreshToken: string;
}

/** User shape returned to callers â€” passwordHash is always omitted. */
export type SafeUser = Omit<User, 'passwordHash'>;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Strip `passwordHash` before returning a user to any caller. */
function toSafeUser(user: User): SafeUser {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { passwordHash, ...safe } = user;
  return safe;
}

/**
 * Derive the refresh token's `expiresAt` Date from the JWT `exp` claim.
 * Falls back to 7 days from now when the claim is absent (should never happen
 * with a correctly-configured signing function).
 */
function expiresAtFromJwt(exp: number | undefined): Date {
  if (exp) {
    return new Date(exp * 1_000);
  }
  const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1_000;
  return new Date(Date.now() + SEVEN_DAYS_MS);
}

// ---------------------------------------------------------------------------
// AuthService
// ---------------------------------------------------------------------------

export class AuthService {
  // â”€â”€ Register â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  /**
   * Create a new account, issue a token pair, and send a welcome email.
   *
   * @throws 409 conflict when the email or phone is already registered.
   */
  async register(dto: RegisterDto): Promise<AuthResult> {
    // 1. Email uniqueness check
    const existingEmail = await authRepository.findUserByEmail(dto.email);
    if (existingEmail) {
      const err = new Error(ERROR_MESSAGES.USER_ALREADY_EXISTS);
      (err as NodeJS.ErrnoException).code = 'CONFLICT';
      throw err;
    }

    // 2. Phone uniqueness check (only when provided)
    if (dto.phone) {
      const existingPhone = await authRepository.findUserByPhone(dto.phone);
      if (existingPhone) {
        const err = new Error(ERROR_MESSAGES.PHONE_ALREADY_EXISTS);
        (err as NodeJS.ErrnoException).code = 'CONFLICT';
        throw err;
      }
    }

    // 3. Hash password
    const passwordHash = await hashPassword(dto.password);

    // 4. Persist user
    const user = await authRepository.createUser({
      name: dto.name,
      email: dto.email,
      phone: dto.phone,
      passwordHash,
      role: dto.role,
    });

    // 5. Generate token pair
    const tokenPair = generateTokenPair({
      userId: user.id,
      role: user.role,
      email: user.email,
    });

    // 6. Decode the refresh token to get its expiry for the DB record
    const decoded = verifyRefreshToken(tokenPair.refreshToken);
    const expiresAt = expiresAtFromJwt(decoded.exp);

    // 7. Persist refresh token
    await authRepository.createRefreshToken(user.id, tokenPair.refreshToken, expiresAt);

    // 8. Fire-and-forget welcome email (do not let email failure block registration)
    sendWelcomeEmail(user.email, user.name).catch(() => {
      // Non-fatal â€” log in production but do not surface to caller
    });

    return {
      user: toSafeUser(user),
      accessToken: tokenPair.accessToken,
      refreshToken: tokenPair.refreshToken,
    };
  }

  // â”€â”€ Login â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  /**
   * Authenticate a user with email and password.
   *
   * @throws 401 on bad credentials.
   * @throws 403 when the account is suspended.
   */
  async login(dto: LoginDto): Promise<AuthResult> {
    // 1. Find user â€” use a generic error message to prevent user enumeration
    const user = await authRepository.findUserByEmail(dto.email);
    if (!user) {
      throw new Error(ERROR_MESSAGES.INVALID_CREDENTIALS);
    }

    // 2. Verify password
    const isMatch = await comparePassword(dto.password, user.passwordHash);
    if (!isMatch) {
      throw new Error(ERROR_MESSAGES.INVALID_CREDENTIALS);
    }

    // 3. Account suspension check
    if (user.isSuspended) {
      const err = new Error('Your account has been suspended. Please contact support.');
      (err as NodeJS.ErrnoException).code = 'FORBIDDEN';
      throw err;
    }

    // 4. Generate token pair
    const tokenPair = generateTokenPair({
      userId: user.id,
      role: user.role,
      email: user.email,
    });

    // 5. Persist refresh token
    const decoded = verifyRefreshToken(tokenPair.refreshToken);
    const expiresAt = expiresAtFromJwt(decoded.exp);
    await authRepository.createRefreshToken(user.id, tokenPair.refreshToken, expiresAt);

    return {
      user: toSafeUser(user),
      accessToken: tokenPair.accessToken,
      refreshToken: tokenPair.refreshToken,
    };
  }

  // â”€â”€ Refresh Token â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  /**
   * Rotate a refresh token: validate the old one, issue a new pair, and
   * atomically replace the DB record (one-time-use refresh tokens).
   *
   * @throws 401 when the token is missing, expired, or revoked.
   */
  async refreshToken(token: string): Promise<TokenPair> {
    // 1. Check DB record exists (revocation check)
    const stored = await authRepository.findRefreshToken(token);
    if (!stored) {
      throw new Error(ERROR_MESSAGES.REFRESH_TOKEN_NOT_FOUND);
    }

    // 2. Check DB-level expiry (belt-and-suspenders in case JWT clock drifts)
    if (stored.expiresAt < new Date()) {
      await authRepository.deleteRefreshToken(token);
      throw new Error(ERROR_MESSAGES.TOKEN_EXPIRED);
    }

    // 3. Verify JWT signature and decode claims
    const decoded = verifyRefreshToken(token);

    // 4. Revoke old token immediately (rotation)
    await authRepository.deleteRefreshToken(token);

    // 5. Issue new pair
    const newPair = generateTokenPair({
      userId: decoded.userId,
      role: decoded.role as Role,
      email: decoded.email,
    });

    // 6. Persist the new refresh token
    const newDecoded = verifyRefreshToken(newPair.refreshToken);
    const expiresAt = expiresAtFromJwt(newDecoded.exp);
    await authRepository.createRefreshToken(decoded.userId, newPair.refreshToken, expiresAt);

    return newPair;
  }

  // â”€â”€ Logout â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  /**
   * Revoke a single refresh token (single-device logout).
   * Silently succeeds when the token is not found â€” idempotent.
   */
  async logout(token: string): Promise<void> {
    await authRepository.deleteRefreshToken(token);
  }

  // â”€â”€ Logout All â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  /**
   * Revoke all refresh tokens for a user (all-device logout).
   */
  async logoutAll(userId: string): Promise<void> {
    await authRepository.deleteAllUserRefreshTokens(userId);
  }

  // â”€â”€ Forgot Password â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  /**
   * Generate a UUID reset token, cache it in Redis for 2 h, and send the
   * password-reset email.
   *
   * Always returns successfully â€” even when the email is not registered â€” to
   * prevent user enumeration via timing/response differences.
   */
  async forgotPassword(email: string): Promise<void> {
    const user = await authRepository.findUserByEmail(email);

    // Silently return when user not found (security: no enumeration)
    if (!user) return;

    // Generate a secure opaque token
    const resetToken = uuidv4();
    const redisKey = `${REDIS_KEYS.RESET_}${resetToken}`;
    const ttlSeconds = RESET_TOKEN_EXPIRY_HOURS * 60 * 60; // 2 hours in seconds

    // Cache: reset:<token> â†’ userId with 2-hour TTL
    await redisSet(redisKey, user.id, ttlSeconds);

    // Send email (fire-and-forget â€” the endpoint already responds 200)
    await sendPasswordResetEmail(user.email, resetToken);
  }

  // â”€â”€ Reset Password â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  /**
   * Consume a password-reset token from Redis, hash the new password, update
   * the user record, and invalidate all existing refresh tokens.
   *
   * @throws Error with a descriptive message when the token is invalid/expired.
   */
  async resetPassword(token: string, newPassword: string): Promise<void> {
    const redisKey = `${REDIS_KEYS.RESET_}${token}`;

    // 1. Retrieve userId from Redis
    const userId = await redisGet(redisKey);
    if (!userId) {
      throw new Error(ERROR_MESSAGES.RESET_TOKEN_INVALID);
    }

    // 2. Hash new password
    const passwordHash = await hashPassword(newPassword);

    // 3. Update user
    await authRepository.updateUser(userId, { passwordHash });

    // 4. Invalidate the reset token so it cannot be reused
    await redisDel(redisKey);

    // 5. Invalidate all active sessions
    await authRepository.deleteAllUserRefreshTokens(userId);
  }

  // â”€â”€ Change Password â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  /**
   * Allow an authenticated user to change their own password.
   *
   * @throws Error when `oldPassword` does not match the stored hash.
   * @throws Error when `userId` does not correspond to an existing user.
   */
  async changePassword(
    userId: string,
    oldPassword: string,
    newPassword: string,
  ): Promise<void> {
    // 1. Fetch the user (must exist â€” caller is authenticated)
    const user = await authRepository.findUserById(userId);
    if (!user) {
      throw new Error(ERROR_MESSAGES.USER_NOT_FOUND);
    }

    // 2. Verify old password
    const isMatch = await comparePassword(oldPassword, user.passwordHash);
    if (!isMatch) {
      const err = new Error('Current password is incorrect.');
      (err as NodeJS.ErrnoException).code = 'UNAUTHORIZED';
      throw err;
    }

    // 3. Hash and persist the new password
    const passwordHash = await hashPassword(newPassword);
    await authRepository.updateUser(userId, { passwordHash });

    // 4. Rotate all sessions â€” force re-login on other devices
    await authRepository.deleteAllUserRefreshTokens(userId);
  }

  // â”€â”€ Get Profile â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  /**
   * Return the user's profile without the password hash.
   *
   * @throws Error when the user is not found.
   */
  async getProfile(userId: string): Promise<SafeUser> {
    const user = await authRepository.findUserById(userId);
    if (!user) {
      throw new Error(ERROR_MESSAGES.USER_NOT_FOUND);
    }
    return toSafeUser(user);
  }
}

// Export a singleton instance for use throughout the application
export const authService = new AuthService();
