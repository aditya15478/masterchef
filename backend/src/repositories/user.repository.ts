import { User, UserAddress, Prisma } from '@prisma/client';
import { prisma } from '@config/database';
import { redisGet, redisSet, redisDel } from '@config/redis';
import { PaginationParams, PaginatedResult } from '@app-types/index';
import { buildPaginatedResult, getPrismaSkipTake } from '@utils/pagination.util';
import { REDIS_KEYS } from '@constants/index';
import { AppError } from '@middleware/error.middleware';

// ---------------------------------------------------------------------------
// Cache TTL
// ---------------------------------------------------------------------------

const USER_CACHE_TTL = 300; // 5 minutes

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function userCacheKey(id: string): string {
  return `${REDIS_KEYS.USER_}${id}`;
}

async function invalidateUserCache(id: string): Promise<void> {
  await redisDel(userCacheKey(id));
}

// ---------------------------------------------------------------------------
// User select shape â€” omit password hash from all public reads
// ---------------------------------------------------------------------------

const userPublicSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  profileImage: true,
  isVerified: true,
  isSuspended: true,
  notificationPrefs: true,
  walletBalance: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

// ---------------------------------------------------------------------------
// Repository
// ---------------------------------------------------------------------------

export class UserRepository {
  /**
   * Paginated list of all users (ADMIN use).
   * Supports optional name / email search, sort by createdAt or name.
   */
  async findAll(params: PaginationParams): Promise<PaginatedResult<Omit<User, 'passwordHash'>>> {
    const { skip, take } = getPrismaSkipTake(params);

    const where: Prisma.UserWhereInput = params.search
      ? {
          OR: [
            { name: { contains: params.search, mode: 'insensitive' } },
            { email: { contains: params.search, mode: 'insensitive' } },
          ],
        }
      : {};

    const allowedSortFields: Record<string, Prisma.UserOrderByWithRelationInput> = {
      createdAt: { createdAt: params.sortOrder ?? 'desc' },
      name: { name: params.sortOrder ?? 'asc' },
      email: { email: params.sortOrder ?? 'asc' },
    };

    const orderBy: Prisma.UserOrderByWithRelationInput =
      params.sortBy && allowedSortFields[params.sortBy]
        ? allowedSortFields[params.sortBy]!
        : { createdAt: 'desc' };

    const [users, total] = await prisma.$transaction([
      prisma.user.findMany({ where, select: userPublicSelect, skip, take, orderBy }),
      prisma.user.count({ where }),
    ]);

    return buildPaginatedResult(users, total, params);
  }

  /**
   * Find a single user by primary key, with a 5-minute Redis cache.
   */
  async findById(id: string): Promise<Omit<User, 'passwordHash'> | null> {
    const cacheKey = userCacheKey(id);
    const cached = await redisGet(cacheKey);
    if (cached) {
      return JSON.parse(cached) as Omit<User, 'passwordHash'>;
    }

    const user = await prisma.user.findUnique({
      where: { id },
      select: userPublicSelect,
    });

    if (user) {
      await redisSet(cacheKey, JSON.stringify(user), USER_CACHE_TTL);
    }

    return user;
  }

  /**
   * Update mutable profile fields (name, phone).
   */
  async update(
    id: string,
    data: Prisma.UserUpdateInput,
  ): Promise<Omit<User, 'passwordHash'>> {
    const user = await prisma.user.update({
      where: { id },
      data,
      select: userPublicSelect,
    });

    await invalidateUserCache(id);
    return user;
  }

  /**
   * Hard-delete a user record. Cascade rules in Prisma handle related rows.
   */
  async delete(id: string): Promise<void> {
    await prisma.user.delete({ where: { id } });
    await invalidateUserCache(id);
  }

  /**
   * Update only the profileImage URL field.
   */
  async updateProfileImage(
    id: string,
    url: string,
  ): Promise<Omit<User, 'passwordHash'>> {
    const user = await prisma.user.update({
      where: { id },
      data: { profileImage: url },
      select: userPublicSelect,
    });

    await invalidateUserCache(id);
    return user;
  }

  /**
   * Flip the isSuspended flag â€” used by ADMIN suspend / unsuspend actions.
   */
  async setSuspended(
    id: string,
    suspended: boolean,
  ): Promise<Omit<User, 'passwordHash'>> {
    const user = await prisma.user.update({
      where: { id },
      data: { isSuspended: suspended },
      select: userPublicSelect,
    });

    await invalidateUserCache(id);
    return user;
  }

  // ---------------------------------------------------------------------------
  // Address operations
  // ---------------------------------------------------------------------------

  /**
   * Create a new address record for the given user.
   */
  async createAddress(
    userId: string,
    data: Omit<Prisma.UserAddressCreateInput, 'user'>,
  ): Promise<UserAddress> {
    return prisma.userAddress.create({
      data: {
        ...data,
        user: { connect: { id: userId } },
      },
    });
  }

  /**
   * Update an existing address.
   * Throws Prisma P2025 (wrapped to AppError by the error handler) if not found.
   */
  async updateAddress(
    id: string,
    data: Prisma.UserAddressUpdateInput,
  ): Promise<UserAddress> {
    return prisma.userAddress.update({ where: { id }, data });
  }

  /**
   * Delete an address by primary key.
   */
  async deleteAddress(id: string): Promise<void> {
    await prisma.userAddress.delete({ where: { id } });
  }

  /**
   * Return all saved addresses for a user, newest first.
   */
  async findAddresses(userId: string): Promise<UserAddress[]> {
    return prisma.userAddress.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Count how many addresses a user already has (for limit enforcement).
   */
  async countAddresses(userId: string): Promise<number> {
    return prisma.userAddress.count({ where: { userId } });
  }

  /**
   * Verify an address belongs to the given user before mutation.
   */
  async findAddressById(id: string): Promise<UserAddress | null> {
    return prisma.userAddress.findUnique({ where: { id } });
  }
}

export const userRepository = new UserRepository();
