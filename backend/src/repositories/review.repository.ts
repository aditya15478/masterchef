import { Review, Prisma } from '@prisma/client';
import { prisma } from '@config/database';
import { PaginationParams, PaginatedResult } from '@app-types/index';
import { getPrismaSkipTake, buildPaginatedResult } from '@utils/pagination.util';

// ---------------------------------------------------------------------------
// Input types
// ---------------------------------------------------------------------------

export interface CreateReviewInput {
  bookingId: string;
  reviewerId: string;
  reviewedUserId: string;
  rating: number;
  comment?: string;
}

export interface AggregateRating {
  avg: number;
  count: number;
}

// ---------------------------------------------------------------------------
// ReviewRepository
// ---------------------------------------------------------------------------

export class ReviewRepository {
  /**
   * Persist a new review record.
   */
  async create(data: CreateReviewInput): Promise<Review> {
    return prisma.review.create({
      data: {
        bookingId: data.bookingId,
        reviewerId: data.reviewerId,
        reviewedUserId: data.reviewedUserId,
        rating: data.rating,
        comment: data.comment ?? null,
      },
      include: {
        reviewer: { select: { id: true, name: true, profileImage: true } },
        reviewedUser: { select: { id: true, name: true } },
      },
    });
  }

  /**
   * Find a review by its primary key.
   */
  async findById(id: string): Promise<Review | null> {
    return prisma.review.findUnique({
      where: { id },
      include: {
        reviewer: { select: { id: true, name: true, profileImage: true } },
        reviewedUser: { select: { id: true, name: true } },
      },
    });
  }

  /**
   * Find a review by its booking (unique â€” one review per booking).
   */
  async findByBooking(bookingId: string): Promise<Review | null> {
    return prisma.review.findUnique({
      where: { bookingId },
      include: {
        reviewer: { select: { id: true, name: true, profileImage: true } },
      },
    });
  }

  /**
   * Paginated list of reviews for a specific chef (by their userId).
   */
  async findByChef(
    chefUserId: string,
    params: PaginationParams,
  ): Promise<PaginatedResult<Review>> {
    const { skip, take } = getPrismaSkipTake(params);

    const where: Prisma.ReviewWhereInput = { reviewedUserId: chefUserId };

    const [data, total] = await prisma.$transaction([
      prisma.review.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          reviewer: { select: { id: true, name: true, profileImage: true } },
        },
      }),
      prisma.review.count({ where }),
    ]);

    return buildPaginatedResult(data, total, params);
  }

  /**
   * Hard-delete a review by its ID.
   */
  async deleteById(id: string): Promise<void> {
    await prisma.review.delete({ where: { id } });
  }

  /**
   * Calculate the aggregate rating (average and count) for a chef.
   * Used to keep chef_profiles.rating in sync.
   */
  async getAggregateRating(chefUserId: string): Promise<AggregateRating> {
    const result = await prisma.review.aggregate({
      where: { reviewedUserId: chefUserId },
      _avg: { rating: true },
      _count: { rating: true },
    });

    return {
      avg: result._avg.rating ?? 0,
      count: result._count.rating,
    };
  }
}

export const reviewRepository = new ReviewRepository();
