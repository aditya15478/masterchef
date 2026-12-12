import { ChefProfile, AvailabilityStatus, Prisma, BookingStatus, PaymentStatus, Role } from '@prisma/client';
import { prisma } from '@config/database';
import { redisGet, redisSet, redisDel } from '@config/redis';
import { PaginationParams, PaginatedResult } from '@app-types/index';
import { buildPaginatedResult, getPrismaSkipTake } from '@utils/pagination.util';
import { REDIS_KEYS } from '@constants/index';

// ---------------------------------------------------------------------------
// Cache helpers
// ---------------------------------------------------------------------------

const CHEF_CACHE_TTL = 300; // 5 minutes

function chefCacheKey(userId: string): string {
  return `${REDIS_KEYS.CHEF_}${userId}`;
}

async function invalidateChefCache(userId: string): Promise<void> {
  await redisDel(chefCacheKey(userId));
}

// ---------------------------------------------------------------------------
// Reusable include shape
// ---------------------------------------------------------------------------

const chefWithUserInclude = {
  user: {
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      profileImage: true,
      isVerified: true,
      isSuspended: true,
      createdAt: true,
    },
  },
} satisfies Prisma.ChefProfileInclude;

// ---------------------------------------------------------------------------
// Search filters type
// ---------------------------------------------------------------------------

export interface ChefSearchFilters {
  cuisine?: string;
  minRating?: number;
  maxBudget?: number;
  city?: string;
}

// ---------------------------------------------------------------------------
// Earnings result type
// ---------------------------------------------------------------------------

export interface ChefEarnings {
  total: number;
  pending: number;
  completed: number;
}

// ---------------------------------------------------------------------------
// Repository
// ---------------------------------------------------------------------------

export class ChefRepository {
  /**
   * Paginated list of all chef profiles joined with their user record.
   * Only approved, non-suspended chefs unless called by ADMIN.
   */
  async findAll(
    params: PaginationParams,
    adminView = false,
    approvalStatus?: 'APPROVED' | 'PENDING',
  ): Promise<PaginatedResult<ChefProfile & { user: object }>> {
    const { skip, take } = getPrismaSkipTake(params);

    const where: Prisma.ChefProfileWhereInput = adminView
      ? { user: { role: Role.CHEF } }
      : {
          isApproved: true,
          user: { isSuspended: false, role: Role.CHEF },
        };

    // Admin-only filter: narrow the otherwise-unrestricted admin view down
    // to just approved or just pending-approval chefs.
    if (adminView && approvalStatus) {
      where.isApproved = approvalStatus === 'APPROVED';
    }

    if (params.search) {
      (where as Prisma.ChefProfileWhereInput & { OR?: unknown[] }).OR = [
        {
          user: {
            name: { contains: params.search, mode: 'insensitive' },
          },
        },
        {
          specialties: {
            has: params.search,
          },
        },
      ];
    }

    const allowedSortFields: Record<string, Prisma.ChefProfileOrderByWithRelationInput> =
      {
        rating: { rating: params.sortOrder ?? 'desc' },
        createdAt: { createdAt: params.sortOrder ?? 'desc' },
        reviewsCount: { reviewsCount: params.sortOrder ?? 'desc' },
        experienceYears: { experienceYears: params.sortOrder ?? 'desc' },
      };

    const orderBy: Prisma.ChefProfileOrderByWithRelationInput =
      params.sortBy && allowedSortFields[params.sortBy]
        ? allowedSortFields[params.sortBy]!
        : { rating: 'desc' };

    const [chefs, total] = await prisma.$transaction([
      prisma.chefProfile.findMany({
        where,
        include: chefWithUserInclude,
        skip,
        take,
        orderBy,
      }),
      prisma.chefProfile.count({ where }),
    ]);

    return buildPaginatedResult(chefs, total, params);
  }

  /**
   * Fetch a single chef profile by its own primary key, joined with user.
   */
  async findById(
    id: string,
  ): Promise<(ChefProfile & { user: object }) | null> {
    return prisma.chefProfile.findUnique({
      where: { id },
      include: chefWithUserInclude,
    });
  }

  /**
   * Fetch a chef profile by the linked user's ID.
   * Cached in Redis keyed on userId.
   */
  async findByUserId(
    userId: string,
  ): Promise<(ChefProfile & { user: object }) | null> {
    const cacheKey = chefCacheKey(userId);
    const cached = await redisGet(cacheKey);
    if (cached) {
      return JSON.parse(cached) as ChefProfile & { user: object };
    }

    const profile = await prisma.chefProfile.findUnique({
      where: { userId },
      include: chefWithUserInclude,
    });

    if (profile) {
      await redisSet(cacheKey, JSON.stringify(profile), CHEF_CACHE_TTL);
    }

    return profile;
  }

  /**
   * Create a new chef profile for the given user.
   */
  async create(
    userId: string,
    data: Omit<Prisma.ChefProfileCreateInput, 'user'>,
  ): Promise<ChefProfile & { user: object }> {
    const profile = await prisma.chefProfile.create({
      data: {
        ...data,
        user: { connect: { id: userId } },
      },
      include: chefWithUserInclude,
    });

    await invalidateChefCache(userId);
    return profile;
  }

  /**
   * Update mutable fields on an existing chef profile identified by userId.
   */
  async update(
    userId: string,
    data: Prisma.ChefProfileUpdateInput,
  ): Promise<ChefProfile & { user: object }> {
    const profile = await prisma.chefProfile.update({
      where: { userId },
      data,
      include: chefWithUserInclude,
    });

    await invalidateChefCache(userId);
    return profile;
  }

  /**
   * Change the availability status of a chef.
   */
  async setAvailability(
    userId: string,
    status: AvailabilityStatus,
  ): Promise<ChefProfile & { user: object }> {
    const profile = await prisma.chefProfile.update({
      where: { userId },
      data: { availabilityStatus: status },
      include: chefWithUserInclude,
    });

    await invalidateChefCache(userId);
    return profile;
  }

  /**
   * Flip the isApproved flag â€” used by ADMIN approve / reject actions.
   * Identified by the ChefProfile primary key.
   */
  async setApproved(
    id: string,
    approved: boolean,
  ): Promise<ChefProfile & { user: object }> {
    const profile = await prisma.chefProfile.update({
      where: { id },
      data: { isApproved: approved },
      include: chefWithUserInclude,
    });

    await invalidateChefCache(profile.userId);
    return profile;
  }

  /**
   * Full-text + filter search across chef profiles.
   * Filters: cuisine specialty, minimum rating, city of linked user address,
   * and maximum hourly rate (treated as budget proxy).
   */
  async search(
    filters: ChefSearchFilters,
    params: PaginationParams,
  ): Promise<PaginatedResult<ChefProfile & { user: object }>> {
    const { skip, take } = getPrismaSkipTake(params);

    const andClauses: Prisma.ChefProfileWhereInput[] = [
      { isApproved: true },
      { user: { isSuspended: false, role: Role.CHEF } },
    ];

    if (filters.cuisine) {
      andClauses.push({
        specialties: { has: filters.cuisine },
      });
    }

    if (filters.minRating !== undefined) {
      andClauses.push({ rating: { gte: filters.minRating } });
    }

    if (filters.maxBudget !== undefined) {
      andClauses.push({ hourlyRate: { lte: filters.maxBudget } });
    }

    if (filters.city) {
      andClauses.push({
        user: {
          addresses: {
            some: {
              city: { contains: filters.city, mode: 'insensitive' },
            },
          },
        },
      });
    }

    if (params.search) {
      andClauses.push({
        OR: [
          { user: { name: { contains: params.search, mode: 'insensitive' } } },
          { specialties: { has: params.search } },
        ],
      });
    }

    const where: Prisma.ChefProfileWhereInput = { AND: andClauses };

    const [chefs, total] = await prisma.$transaction([
      prisma.chefProfile.findMany({
        where,
        include: chefWithUserInclude,
        skip,
        take,
        orderBy: { rating: 'desc' },
      }),
      prisma.chefProfile.count({ where }),
    ]);

    return buildPaginatedResult(chefs, total, params);
  }

  /**
   * Aggregate earnings for a chef from their completed bookings' payment records.
   *
   * - `total`     â†’ sum of chefAmount across all non-failed payments
   * - `completed` â†’ sum of chefAmount where paymentStatus = COMPLETED
   * - `pending`   â†’ total - completed
   */
  async getEarnings(userId: string): Promise<ChefEarnings> {
    const payments = await prisma.payment.findMany({
      where: {
        booking: {
          chefId: userId,
          bookingStatus: BookingStatus.COMPLETED,
        },
        paymentStatus: {
          not: PaymentStatus.FAILED,
        },
      },
      select: {
        chefAmount: true,
        paymentStatus: true,
      },
    });

    let completed = 0;
    let pending = 0;

    for (const p of payments) {
      if (p.paymentStatus === PaymentStatus.COMPLETED) {
        completed += p.chefAmount;
      } else {
        pending += p.chefAmount;
      }
    }

    return {
      total: completed + pending,
      pending,
      completed,
    };
  }
}

export const chefRepository = new ChefRepository();
