import { User, RefreshToken, Role } from '@prisma/client';
import { prisma } from '@config/database';

// ---------------------------------------------------------------------------
// Input types
// ---------------------------------------------------------------------------

export interface CreateUserInput {
  name: string;
  email: string;
  phone?: string;
  passwordHash: string;
  role: Role;
}

export interface UpdateUserInput {
  name?: string;
  email?: string;
  phone?: string;
  passwordHash?: string;
  profileImage?: string;
  isVerified?: boolean;
  isSuspended?: boolean;
}

// ---------------------------------------------------------------------------
// AuthRepository
// ---------------------------------------------------------------------------

/**
 * Data-access layer for authentication-related operations.
 * All database I/O is performed here; no business logic lives in this class.
 */
export class AuthRepository {
  /**
   * Find a user by their email address.
   * Returns `null` when no match is found.
   */
  async findUserByEmail(email: string): Promise<User | null> {
    return prisma.user.findUnique({
      where: { email },
    });
  }

  /**
   * Find a user by their primary key (UUID).
   * Returns `null` when no match is found.
   */
  async findUserById(id: string): Promise<User | null> {
    return prisma.user.findUnique({
      where: { id },
    });
  }

  /**
   * Find a user by their phone number.
   * Returns `null` when no match is found.
   */
  async findUserByPhone(phone: string): Promise<User | null> {
    return prisma.user.findUnique({
      where: { phone },
    });
  }

  /**
   * Persist a new user record.
   * The caller is responsible for supplying a hashed password.
   */
  async createUser(data: CreateUserInput): Promise<User> {
    return prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        phone: data.phone ?? null,
        passwordHash: data.passwordHash,
        role: data.role,
      },
    });
  }

  /**
   * Apply a partial update to an existing user.
   * Only the fields present in `data` are written.
   */
  async updateUser(id: string, data: UpdateUserInput): Promise<User> {
    return prisma.user.update({
      where: { id },
      data,
    });
  }

  /**
   * Persist a new refresh token record.
   *
   * @param userId    Owner of the token
   * @param token     Raw JWT refresh token string (stored as-is; consider hashing in high-security environments)
   * @param expiresAt Absolute expiry timestamp derived from the JWT `exp` claim
   */
  async createRefreshToken(
    userId: string,
    token: string,
    expiresAt: Date,
  ): Promise<RefreshToken> {
    return prisma.refreshToken.create({
      data: {
        userId,
        token,
        expiresAt,
      },
    });
  }

  /**
   * Look up a refresh token by its raw string value.
   * Returns `null` if the token has been revoked or never existed.
   */
  async findRefreshToken(token: string): Promise<RefreshToken | null> {
    return prisma.refreshToken.findUnique({
      where: { token },
    });
  }

  /**
   * Hard-delete a single refresh token, effectively revoking it.
   * Silently succeeds when the token does not exist.
   */
  async deleteRefreshToken(token: string): Promise<void> {
    await prisma.refreshToken
      .delete({ where: { token } })
      .catch(() => {
        // Token may have already been deleted (e.g. race condition on logout).
        // This is not an error worth surfacing.
      });
  }

  /**
   * Hard-delete all refresh tokens belonging to a user.
   * Used to force a global logout across all sessions/devices.
   */
  async deleteAllUserRefreshTokens(userId: string): Promise<void> {
    await prisma.refreshToken.deleteMany({
      where: { userId },
    });
  }
}

// Export a singleton instance for use throughout the application
export const authRepository = new AuthRepository();
