import apiClient from '@/lib/axios'
import type { ApiResponse, PaginatedResponse, Payment } from '@/types'

// ── DTOs ──────────────────────────────────────────────────────────────────────

export interface InitiateRazorpayRequest {
  bookingId: string
}

export interface InitiateRazorpayResponse {
  orderId: string
  amount: number
  currency: string
  keyId: string
}

export interface VerifyRazorpayRequest {
  bookingId: string
  razorpayOrderId: string
  razorpayPaymentId: string
  razorpaySignature: string
}

export interface InitiateStripeRequest {
  bookingId: string
  successUrl: string
  cancelUrl: string
}

export interface InitiateStripeResponse {
  sessionId: string
  sessionUrl: string
}

export interface GetPaymentsParams {
  page?: number
  limit?: number
  status?: string
}

export interface RefundPaymentRequest {
  reason?: string
}

// ── Service functions ─────────────────────────────────────────────────────────

/**
 * Create a Razorpay order for the given booking.
 * The returned orderId must be passed to the Razorpay checkout SDK.
 */
export async function initiateRazorpay(
  payload: InitiateRazorpayRequest,
): Promise<ApiResponse<InitiateRazorpayResponse>> {
  const { data } = await apiClient.post<
    ApiResponse<InitiateRazorpayResponse>
  >('/api/v1/payments/razorpay/initiate', payload)
  return data
}

/**
 * Verify the Razorpay payment signature after the user completes checkout.
 * Marks the booking payment as PAID on success.
 */
export async function verifyRazorpay(
  payload: VerifyRazorpayRequest,
): Promise<ApiResponse<Payment>> {
  const { data } = await apiClient.post<ApiResponse<Payment>>(
    '/api/v1/payments/razorpay/verify',
    payload,
  )
  return data
}

/**
 * Create a Stripe Checkout Session for the given booking.
 * The returned sessionUrl should be used to redirect the user.
 */
export async function initiateStripe(
  payload: InitiateStripeRequest,
): Promise<ApiResponse<InitiateStripeResponse>> {
  const { data } = await apiClient.post<ApiResponse<InitiateStripeResponse>>(
    '/api/v1/payments/stripe/initiate',
    payload,
  )
  return data
}

/**
 * Retrieve all payments for the authenticated user (customer or chef).
 */
export async function getMyPayments(
  params: GetPaymentsParams = {},
): Promise<PaginatedResponse<Payment>> {
  const { data } = await apiClient.get<PaginatedResponse<Payment>>(
    '/api/v1/payments/my',
    { params },
  )
  return data
}

/**
 * Retrieve all payments across the platform. Admin only.
 */
export async function getAllPayments(
  params: GetPaymentsParams = {},
): Promise<PaginatedResponse<Payment>> {
  const { data } = await apiClient.get<PaginatedResponse<Payment>>(
    '/api/v1/payments',
    { params },
  )
  return data
}

/**
 * Fetch a single payment record by ID.
 */
export async function getPaymentById(
  paymentId: string,
): Promise<ApiResponse<Payment>> {
  const { data } = await apiClient.get<ApiResponse<Payment>>(
    `/api/v1/payments/${paymentId}`,
  )
  return data
}

/**
 * Issue a refund for a completed payment. Admin only.
 */
export async function refundPayment(
  paymentId: string,
  payload: RefundPaymentRequest = {},
): Promise<ApiResponse<Payment>> {
  const { data } = await apiClient.post<ApiResponse<Payment>>(
    `/api/v1/payments/${paymentId}/refund`,
    payload,
  )
  return data
}
