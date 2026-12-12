import apiClient from '@/lib/axios'
import type { ApiResponse, PaginatedResponse, Booking } from '@/types'

// ── DTOs ──────────────────────────────────────────────────────────────────────

export interface CreateOfferRequest {
  requestId: string
  agreedPrice: number
  message?: string
}

export interface CreateDirectBookingRequest {
  chefId: string
  dishName: string
  cuisine: string
  peopleCount: number
  date: string
  time: string
  budget: number
  ingredientsList?: string[]
}

export interface GetBookingsParams {
  page?: number
  limit?: number
  status?: string
  perspective?: 'USER' | 'CHEF'
}

// ── Service functions ─────────────────────────────────────────────────────────

/**
 * User books a specific chef directly at the platform-fixed price.
 * Creates a PENDING booking that the chef must accept or decline.
 */
export async function createDirectBooking(
  payload: CreateDirectBookingRequest,
): Promise<ApiResponse<Booking>> {
  const { data } = await apiClient.post<ApiResponse<Booking>>(
    '/api/v1/bookings/direct',
    payload,
  )
  return data
}

/**
 * Chef creates an offer in response to a customer's open request.
 */
export async function createOffer(
  payload: CreateOfferRequest,
): Promise<ApiResponse<Booking>> {
  const { data } = await apiClient.post<ApiResponse<Booking>>(
    '/api/v1/bookings/offer',
    payload,
  )
  return data
}

/**
 * Customer accepts a chef's offer, moving the booking to ACCEPTED.
 */
export async function acceptBooking(
  bookingId: string,
): Promise<ApiResponse<Booking>> {
  const { data } = await apiClient.post<ApiResponse<Booking>>(
    `/api/v1/bookings/${bookingId}/accept`,
  )
  return data
}

/**
 * Customer or chef rejects an offer.
 */
export async function rejectBooking(
  bookingId: string,
): Promise<ApiResponse<Booking>> {
  const { data } = await apiClient.post<ApiResponse<Booking>>(
    `/api/v1/bookings/${bookingId}/reject`,
  )
  return data
}

/**
 * Either party can cancel a booking before the session starts.
 */
export async function cancelBooking(
  bookingId: string,
  reason?: string,
): Promise<ApiResponse<Booking>> {
  const { data } = await apiClient.post<ApiResponse<Booking>>(
    `/api/v1/bookings/${bookingId}/cancel`,
    reason ? { reason } : undefined,
  )
  return data
}

export interface CancellationPreview {
  role: 'USER' | 'CHEF' | 'ADMIN'
  /** false while the booking is still PENDING (chef has not accepted) */
  wasAccepted: boolean
  canCancel: boolean
  hoursSinceAccepted: number
  freeHoursRemaining: number
  isFree: boolean
  feePercent: number
  tierLabel: string
  agreedPrice: number
  fee: number
  /** What the customer gets back */
  refundAmount: number
  /** What is debited from the chef's wallet (chef cancelling only) */
  walletPenalty: number
  /** Fee taken from the customer's wallet (unpaid / pay-at-delivery bookings) */
  walletDeduction: number
  paymentMethod: string | null
}

/**
 * What would cancelling cost right now? (fee, refund, chef wallet penalty)
 */
export async function getCancellationPreview(
  bookingId: string,
): Promise<ApiResponse<CancellationPreview>> {
  const { data } = await apiClient.get<ApiResponse<CancellationPreview>>(
    `/api/v1/bookings/${bookingId}/cancellation-preview`,
  )
  return data
}

export interface WalletTransaction {
  id: string
  bookingId: string | null
  type: 'CANCELLATION_PENALTY' | 'EARNING' | 'ADJUSTMENT'
  amount: number
  description: string
  createdAt: string
}

export async function getWallet(): Promise<
  ApiResponse<{ balance: number; transactions: WalletTransaction[] }>
> {
  const { data } = await apiClient.get<
    ApiResponse<{ balance: number; transactions: WalletTransaction[] }>
  >('/api/v1/payments/wallet')
  return data
}

/**
 * Chef marks the session as started (IN_PROGRESS).
 */
export async function startBooking(
  bookingId: string,
): Promise<ApiResponse<Booking>> {
  const { data } = await apiClient.post<ApiResponse<Booking>>(
    `/api/v1/bookings/${bookingId}/start`,
  )
  return data
}

/**
 * Chef marks the session as completed.
 */
export async function completeBooking(
  bookingId: string,
): Promise<ApiResponse<Booking>> {
  const { data } = await apiClient.post<ApiResponse<Booking>>(
    `/api/v1/bookings/${bookingId}/complete`,
  )
  return data
}

/**
 * Retrieve all bookings for the currently authenticated user.
 * Returns customer bookings for USER role, chef bookings for CHEF role.
 */
export async function getMyBookings(
  params: GetBookingsParams = {},
): Promise<PaginatedResponse<Booking>> {
  const { data } = await apiClient.get<PaginatedResponse<Booking>>(
    '/api/v1/bookings/my',
    { params },
  )
  return data
}

/**
 * Retrieve all bookings across the platform. Admin only.
 */
export async function getAllBookings(
  params: GetBookingsParams = {},
): Promise<PaginatedResponse<Booking>> {
  const { data } = await apiClient.get<PaginatedResponse<Booking>>(
    '/api/v1/bookings',
    { params },
  )
  return data
}

/**
 * Fetch a single booking by its ID.
 */
export async function getBookingById(
  bookingId: string,
): Promise<ApiResponse<Booking>> {
  const { data } = await apiClient.get<ApiResponse<Booking>>(
    `/api/v1/bookings/${bookingId}`,
  )
  return data
}
