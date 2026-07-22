import apiClient from '@/lib/axios'
import type { ApiResponse, PaginatedResponse, Review } from '@/types'

// ── DTOs ──────────────────────────────────────────────────────────────────────

export interface CreateReviewRequest {
  bookingId: string
  reviewedUserId: string
  rating: number       // 1 – 5
  comment: string
}

export interface GetChefReviewsParams {
  page?: number
  limit?: number
  minRating?: number
}

// ── Service functions ─────────────────────────────────────────────────────────

/**
 * Submit a review for a completed booking.
 * Both the customer and chef can leave a review for the other party.
 */
export async function createReview(
  payload: CreateReviewRequest,
): Promise<ApiResponse<Review>> {
  const { data } = await apiClient.post<ApiResponse<Review>>(
    '/api/v1/reviews',
    payload,
  )
  return data
}

/**
 * Fetch all reviews for a given chef, sorted by most recent.
 */
export async function getChefReviews(
  chefUserId: string,
  params: GetChefReviewsParams = {},
): Promise<PaginatedResponse<Review>> {
  const { data } = await apiClient.get<PaginatedResponse<Review>>(
    `/api/v1/reviews/chef/${chefUserId}`,
    { params },
  )
  return data
}

/**
 * Fetch a single review by its ID.
 */
export async function getReviewById(
  reviewId: string,
): Promise<ApiResponse<Review>> {
  const { data } = await apiClient.get<ApiResponse<Review>>(
    `/api/v1/reviews/${reviewId}`,
  )
  return data
}

/**
 * Remove a review. Admin or the original reviewer only.
 */
export async function deleteReview(
  reviewId: string,
): Promise<ApiResponse<null>> {
  const { data } = await apiClient.delete<ApiResponse<null>>(
    `/api/v1/reviews/${reviewId}`,
  )
  return data
}
