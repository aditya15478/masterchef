import { Review, BookingStatus, Role } from '@prisma/client';
import { prisma } from '@config/database';
import { logger } from '@config/logger';
import { reviewRepository, CreateReviewInput } from '@repositories/review.repository';
import { PaginationParams, PaginatedResult } from '@app-types/index';

// ---------------------------------------------------------------------------
// Input DTO
// ---------------------------------------------------------------------------

export interface CreateReviewDto {
  bookingId: string;
  rating: number;
  comment?: string;
}

// ---------------------------------------------------------------------------
// ReviewService
// ---------------------------------------------------------------------------

export class ReviewService {
  /**
   * Submit a review for a completed booking.
   * Rules:
   *   - The booking must be in COMPLETED status.
   *   - A review must not already exist for this booking.
   *   - The reviewer must be a participant in the booking (user or chef).
   *   - The reviewed party is the other participant.
   */
  async create(reviewerId: string, dto: CreateReviewDto): Promise<Review> {
    const booking = await prisma.booking.findUnique({
      where: { id: dto.bookingId },
      include: { user: true, chef: true },
    });

    if (!booking) {
      throw Object.assign(new Error('Booking not found'), { statusCode: 404 });
    }

    if (booking.bookingStatus !== BookingStatus.COMPLETED) {
      throw Object.assign(
        new Error('Reviews can only be submitted after a booking is completed'),
        { statusCode: 400 },
      );
    }

    // Verify the reviewer is a participant and resolve who is being reviewed
    let reviewedUserId: string;
    if (booking.userId === reviewerId) {
      // Customer reviewing the chef
      reviewedUserId = booking.chefId;
    } else if (booking.chefId === reviewerId) {
      // Chef reviewing the customer
      reviewedUserId = booking.userId;
    } else {
      throw Object.assign(
        new Error('You are not a participant in this booking'),
        { statusCode: 403 },
      );
    }

    // Guard: one review per booking (enforced by DB unique constraint too)
    const existing = await reviewRepository.findByBooking(dto.bookingId);
    if (existing) {
      throw Object.assign(
        new Error('A review has already been submitted for this booking'),
        { statusCode: 409 },
      );
    }

    const input: CreateReviewInput = {
      bookingId: dto.bookingId,
      reviewerId,
      reviewedUserId,
      rating: dto.rating,
      comment: dto.comment,
    };

    const review = await reviewRepository.create(input);

    // Update chef rating asynchronously â€” do not block the response
    void this.recalculateChefRating(reviewedUserId).catch((err: unknown) => {
      logger.error('[ReviewService] Failed to recalculate chef rating', { error: err });
    });

    return review;
  }

  /**
   * Get paginated reviews for a chef.
   */
  async getForChef(
    chefUserId: string,
    params: PaginationParams,
  ): Promise<PaginatedResult<Review>> {
    return reviewRepository.findByChef(chefUserId, params);
  }

  /**
   * Get a single review by ID.
   */
  async getById(id: string): Promise<Review> {
    const review = await reviewRepository.findById(id);
    if (!review) {
      throw Object.assign(new Error('Review not found'), { statusCode: 404 });
    }
    return review;
  }

  /**
   * Delete a review.
   * Rules:
   *   - The reviewer can delete their own review.
   *   - An ADMIN can delete any review.
   */
  async deleteReview(id: string, userId: string, role: Role): Promise<void> {
    const review = await reviewRepository.findById(id);
    if (!review) {
      throw Object.assign(new Error('Review not found'), { statusCode: 404 });
    }

    if (role !== Role.ADMIN && review.reviewerId !== userId) {
      throw Object.assign(
        new Error('You are not authorised to delete this review'),
        { statusCode: 403 },
      );
    }

    const { reviewedUserId } = review;

    await reviewRepository.deleteById(id);

    // Recalculate the chef's rating after deletion
    void this.recalculateChefRating(reviewedUserId).catch((err: unknown) => {
      logger.error('[ReviewService] Failed to recalculate chef rating after delete', {
        error: err,
      });
    });
  }

  /**
   * Recompute and persist the average rating and review count on the chef's profile.
   * No-ops gracefully when the user has no chef profile.
   */
  async recalculateChefRating(chefUserId: string): Promise<void> {
    const profile = await prisma.chefProfile.findUnique({
      where: { userId: chefUserId },
      select: { id: true },
    });

    if (!profile) {
      // The reviewed user might be a customer; not an error
      return;
    }

    const { avg, count } = await reviewRepository.getAggregateRating(chefUserId);

    await prisma.chefProfile.update({
      where: { userId: chefUserId },
      data: {
        rating: parseFloat(avg.toFixed(2)),
        reviewsCount: count,
      },
    });

    logger.debug('[ReviewService] Chef rating recalculated', {
      chefUserId,
      newRating: avg,
      reviewsCount: count,
    });
  }
}

export const reviewService = new ReviewService();
