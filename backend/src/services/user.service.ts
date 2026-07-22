import { User, UserAddress, Role } from '@prisma/client';
import { prisma } from '@config/database';
import { userRepository } from '@repositories/user.repository';
import { AppError } from '@middleware/error.middleware';
import { PaginationParams, PaginatedResult } from '@app-types/index';
import {
  ERROR_MESSAGES,
  MAX_ADDRESSES_PER_USER,
} from '@constants/index';
import { logger } from '@config/logger';

// ---------------------------------------------------------------------------
// Upload strategy type â€” keeps the service decoupled from any specific SDK
// ---------------------------------------------------------------------------

export interface UploadedFile {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
  size: number;
}

// ---------------------------------------------------------------------------
// Internal file-to-URL helper
// ---------------------------------------------------------------------------

/**
 * Persists a buffer to the configured object storage (Cloudinary / S3 / local
 * disk) and returns the public URL.
 *
 * Currently implemented as a local `/uploads` path so the service compiles and
 * runs without cloud credentials.  Replace the body with your SDK call when
 * cloud storage is available.
 */
async function persistFile(
  file: UploadedFile,
  folder: string,
): Promise<string> {
  // In a real deployment replace the block below with, e.g.:
  //   const result = await cloudinary.uploader.upload_stream(...)
  //   return result.secure_url;
  const ext = file.originalname.split('.').pop() ?? 'bin';
  const timestamp = Date.now();
  const slug = file.originalname
    .replace(/[^a-z0-9]/gi, '_')
    .toLowerCase()
    .substring(0, 40);
  const filename = `${folder}_${timestamp}_${slug}.${ext}`;
  const publicUrl = `/uploads/${folder}/${filename}`;
  logger.info(`[UserService] File persisted (stub): ${publicUrl}`);
  return publicUrl;
}

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

export class UserService {
  // -------------------------------------------------------------------------
  // Read operations
  // -------------------------------------------------------------------------

  /**
   * Paginated list of all users â€” restricted to ADMIN callers in the
   * controller layer.
   */
  async getAll(
    params: PaginationParams,
  ): Promise<PaginatedResult<Omit<User, 'passwordHash'>>> {
    return userRepository.findAll(params);
  }

  /**
   * Fetch a single user profile by ID.
   * Throws 404 when the user does not exist.
   */
  async getById(id: string): Promise<Omit<User, 'passwordHash'>> {
    const user = await userRepository.findById(id);
    if (!user) {
      throw new AppError(ERROR_MESSAGES.USER_NOT_FOUND, 404, 'USER_NOT_FOUND');
    }
    return user;
  }

  // -------------------------------------------------------------------------
  // Mutations
  // -------------------------------------------------------------------------

  /**
   * Update mutable profile fields (name, phone).
   * Users may only update their own profile; ADMIN can update any.
   */
  async updateProfile(
    userId: string,
    data: { name?: string; phone?: string },
  ): Promise<Omit<User, 'passwordHash'>> {
    await this.getById(userId); // existence check

    const payload: Record<string, unknown> = {};
    if (data.name !== undefined) payload['name'] = data.name.trim();
    if (data.phone !== undefined) payload['phone'] = data.phone.trim() || null;

    return userRepository.update(userId, payload);
  }

  /**
   * Delete a user.
   *
   * Rules:
   *   - A USER or CHEF may delete their own account.
   *   - An ADMIN may delete any account.
   *   - No one can delete an ADMIN account from this endpoint.
   */
  async deleteUser(
    targetId: string,
    requestorId: string,
    requestorRole: Role,
  ): Promise<void> {
    const target = await this.getById(targetId);

    const isSelf = targetId === requestorId;
    const isAdmin = requestorRole === 'ADMIN';

    if (!isSelf && !isAdmin) {
      throw new AppError(ERROR_MESSAGES.FORBIDDEN, 403, 'FORBIDDEN');
    }

    if (target.role === 'ADMIN' && !isSelf) {
      // Admins cannot delete other admin accounts
      throw new AppError(
        'Admin accounts cannot be deleted by another admin.',
        403,
        'FORBIDDEN',
      );
    }

    // Bookings/reviews/chat messages reference the user with onDelete: Restrict,
    // so a raw delete would otherwise surface as an opaque Prisma FK violation.
    // Check up front and return a clear, actionable message instead.
    const [bookingCount, reviewCount, messageCount] = await Promise.all([
      prisma.booking.count({ where: { OR: [{ userId: targetId }, { chefId: targetId }] } }),
      prisma.review.count({ where: { OR: [{ reviewerId: targetId }, { reviewedUserId: targetId }] } }),
      prisma.chatMessage.count({ where: { OR: [{ senderId: targetId }, { receiverId: targetId }] } }),
    ]);

    if (bookingCount > 0 || reviewCount > 0 || messageCount > 0) {
      throw new AppError(
        'This account has existing bookings, reviews, or messages and cannot be deleted.',
        409,
        'USER_HAS_DEPENDENT_RECORDS',
      );
    }

    await userRepository.delete(targetId);
    logger.info(`[UserService] User ${targetId} deleted by ${requestorId}`);
  }

  /**
   * Upload a new profile image and persist the URL.
   * Returns the resolved public URL.
   */
  async uploadProfileImage(
    userId: string,
    file: UploadedFile,
  ): Promise<string> {
    await this.getById(userId); // existence check

    const url = await persistFile(file, 'profile-images');
    await userRepository.updateProfileImage(userId, url);
    logger.info(`[UserService] Profile image updated for user ${userId}: ${url}`);
    return url;
  }

  // -------------------------------------------------------------------------
  // Address operations
  // -------------------------------------------------------------------------

  /** Return all saved addresses for the requesting user. */
  async getAddresses(userId: string): Promise<UserAddress[]> {
    return userRepository.findAddresses(userId);
  }

  /**
   * Add a new address, enforcing the per-user address cap.
   */
  async addAddress(
    userId: string,
    data: {
      address: string;
      city: string;
      state: string;
      country: string;
      latitude?: number;
      longitude?: number;
      isDefault?: boolean;
    },
  ): Promise<UserAddress> {
    const count = await userRepository.countAddresses(userId);
    if (count >= MAX_ADDRESSES_PER_USER) {
      throw new AppError(
        ERROR_MESSAGES.ADDRESS_LIMIT_EXCEEDED,
        400,
        'ADDRESS_LIMIT_EXCEEDED',
      );
    }

    return userRepository.createAddress(userId, {
      address: data.address.trim(),
      city: data.city.trim(),
      state: data.state.trim(),
      country: data.country.trim(),
      latitude: data.latitude ?? null,
      longitude: data.longitude ?? null,
      isDefault: data.isDefault ?? false,
    });
  }

  /**
   * Update an existing address, verifying ownership first.
   */
  async updateAddress(
    userId: string,
    addressId: string,
    data: {
      address?: string;
      city?: string;
      state?: string;
      country?: string;
      latitude?: number;
      longitude?: number;
      isDefault?: boolean;
    },
  ): Promise<UserAddress> {
    await this._assertAddressOwnership(userId, addressId);

    const payload: Record<string, unknown> = {};
    if (data.address !== undefined) payload['address'] = data.address.trim();
    if (data.city !== undefined) payload['city'] = data.city.trim();
    if (data.state !== undefined) payload['state'] = data.state.trim();
    if (data.country !== undefined) payload['country'] = data.country.trim();
    if (data.latitude !== undefined) payload['latitude'] = data.latitude;
    if (data.longitude !== undefined) payload['longitude'] = data.longitude;
    if (data.isDefault !== undefined) payload['isDefault'] = data.isDefault;

    return userRepository.updateAddress(addressId, payload);
  }

  /**
   * Delete an address after verifying ownership.
   */
  async deleteAddress(userId: string, addressId: string): Promise<void> {
    await this._assertAddressOwnership(userId, addressId);
    await userRepository.deleteAddress(addressId);
  }

  // -------------------------------------------------------------------------
  // Admin actions
  // -------------------------------------------------------------------------

  /**
   * Suspend a user â€” prevents login via the `isSuspended` flag.
   * Only ADMIN callers may invoke this (enforced in controller).
   */
  async suspend(targetId: string): Promise<Omit<User, 'passwordHash'>> {
    const user = await this.getById(targetId);
    if (user.isSuspended) {
      throw new AppError('User is already suspended.', 400, 'ALREADY_SUSPENDED');
    }
    const updated = await userRepository.setSuspended(targetId, true);
    logger.info(`[UserService] User ${targetId} suspended`);
    return updated;
  }

  /**
   * Lift a suspension from a user account.
   */
  async unsuspend(targetId: string): Promise<Omit<User, 'passwordHash'>> {
    const user = await this.getById(targetId);
    if (!user.isSuspended) {
      throw new AppError('User is not currently suspended.', 400, 'NOT_SUSPENDED');
    }
    const updated = await userRepository.setSuspended(targetId, false);
    logger.info(`[UserService] User ${targetId} unsuspended`);
    return updated;
  }

  // -------------------------------------------------------------------------
  // Notification preferences
  // -------------------------------------------------------------------------

  private static readonly DEFAULT_NOTIFICATION_PREFS = {
    bookingRequests: true,
    bookingUpdates: true,
    paymentReceived: true,
    newMessages: true,
    newReviews: true,
    marketing: false,
  };

  /**
   * Fetch the authenticated user's notification preferences, falling back to
   * sensible defaults (all transactional notifications on, marketing off)
   * when the user has never saved a preference before.
   */
  async getNotificationPrefs(
    userId: string,
  ): Promise<typeof UserService.DEFAULT_NOTIFICATION_PREFS> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { notificationPrefs: true },
    });
    if (!user) {
      throw new AppError(ERROR_MESSAGES.USER_NOT_FOUND, 404, 'USER_NOT_FOUND');
    }
    return {
      ...UserService.DEFAULT_NOTIFICATION_PREFS,
      ...(user.notificationPrefs as Record<string, boolean> | null),
    };
  }

  /**
   * Overwrite the authenticated user's notification preferences.
   */
  async updateNotificationPrefs(
    userId: string,
    prefs: typeof UserService.DEFAULT_NOTIFICATION_PREFS,
  ): Promise<typeof UserService.DEFAULT_NOTIFICATION_PREFS> {
    await userRepository.update(userId, { notificationPrefs: prefs });
    return prefs;
  }

  // -------------------------------------------------------------------------
  // Private helpers
  // -------------------------------------------------------------------------

  private async _assertAddressOwnership(
    userId: string,
    addressId: string,
  ): Promise<void> {
    const address = await userRepository.findAddressById(addressId);
    if (!address) {
      throw new AppError(ERROR_MESSAGES.ADDRESS_NOT_FOUND, 404, 'ADDRESS_NOT_FOUND');
    }
    if (address.userId !== userId) {
      throw new AppError(ERROR_MESSAGES.FORBIDDEN, 403, 'FORBIDDEN');
    }
  }
}

export const userService = new UserService();
