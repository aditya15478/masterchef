import apiClient from '@/lib/axios'
import type { ApiResponse, PaginatedResponse, BookingRequest } from '@/types'

// ── DTOs ──────────────────────────────────────────────────────────────────────

export interface CreateRequestPayload {
  dishName: string
  cuisine: string
  peopleCount: number
  date: string       // ISO date string
  time: string       // HH:mm
  budget: number
  ingredientsList?: string[]
}

export interface UpdateRequestPayload {
  dishName?: string
  cuisine?: string
  peopleCount?: number
  date?: string
  time?: string
  budget?: number
  ingredientsList?: string[]
}

export interface GetRequestsParams {
  page?: number
  limit?: number
  status?: string
  cuisine?: string
}

// ── Service functions ─────────────────────────────────────────────────────────

/**
 * Customer posts a new cooking request that chefs can browse and offer on.
 */
export async function createRequest(
  payload: CreateRequestPayload,
): Promise<ApiResponse<BookingRequest>> {
  const { data } = await apiClient.post<ApiResponse<BookingRequest>>(
    '/api/v1/requests',
    payload,
  )
  return data
}

/**
 * Get all requests (Admin view).
 */
export async function getRequests(
  params: GetRequestsParams = {},
): Promise<PaginatedResponse<BookingRequest>> {
  const { data } = await apiClient.get<PaginatedResponse<BookingRequest>>(
    '/api/v1/requests',
    { params },
  )
  return data
}

/**
 * Get all OPEN requests that chefs can browse and make offers on.
 */
export async function getOpenRequests(
  params: GetRequestsParams = {},
): Promise<PaginatedResponse<BookingRequest>> {
  const { data } = await apiClient.get<PaginatedResponse<BookingRequest>>(
    '/api/v1/requests/open',
    { params },
  )
  return data
}

/**
 * Get all requests created by the currently authenticated customer.
 */
export async function getMyRequests(
  params: GetRequestsParams = {},
): Promise<PaginatedResponse<BookingRequest>> {
  const { data } = await apiClient.get<PaginatedResponse<BookingRequest>>(
    '/api/v1/requests/my',
    { params },
  )
  return data
}

/**
 * Fetch a single request by its ID, including any associated offers.
 */
export async function getRequestById(
  requestId: string,
): Promise<ApiResponse<BookingRequest>> {
  const { data } = await apiClient.get<ApiResponse<BookingRequest>>(
    `/api/v1/requests/${requestId}`,
  )
  return data
}

/**
 * Update a pending request before any chef has made an offer.
 */
export async function updateRequest(
  requestId: string,
  payload: UpdateRequestPayload,
): Promise<ApiResponse<BookingRequest>> {
  const { data } = await apiClient.patch<ApiResponse<BookingRequest>>(
    `/api/v1/requests/${requestId}`,
    payload,
  )
  return data
}

/**
 * Cancel an open request. Only the owning customer or an admin can do this.
 */
export async function cancelRequest(
  requestId: string,
): Promise<ApiResponse<BookingRequest>> {
  const { data } = await apiClient.patch<ApiResponse<BookingRequest>>(
    `/api/v1/requests/${requestId}/cancel`,
  )
  return data
}

/**
 * Hard-delete a request. Admin only.
 */
export async function deleteRequest(
  requestId: string,
): Promise<ApiResponse<null>> {
  const { data } = await apiClient.delete<ApiResponse<null>>(
    `/api/v1/requests/${requestId}`,
  )
  return data
}
