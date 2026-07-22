import apiClient from '@/lib/axios'
import type { ApiResponse, PaginatedResponse, ChefProfile, User, Payment } from '@/types'

// ── DTOs ──────────────────────────────────────────────────────────────────────

export interface PlatformStats {
  totalUsers: number
  totalChefs: number
  totalCustomers: number
  activeBookings: number
  completedBookings: number
  totalRevenue: number
  platformFeeCollected: number
  pendingApprovals: number
  newUsersThisMonth: number
  bookingsThisMonth: number
  revenueThisMonth: number
}

export interface RevenueData {
  totalRevenue: number
  platformFees: number
  chefPayouts: number
  revenueByMonth: Array<{
    month: string
    revenue: number
    bookings: number
    fees: number
  }>
}

export interface GetTransactionsParams {
  page?: number
  limit?: number
  status?: string
  startDate?: string
  endDate?: string
}

export interface ActivityItem {
  id: string
  type: 'BOOKING' | 'REGISTRATION' | 'PAYMENT' | 'REVIEW'
  message: string
  userId: string
  userName: string
  createdAt: string
}

export interface RejectChefRequest {
  reason?: string
}

// ── Service functions ─────────────────────────────────────────────────────────

/**
 * Retrieve high-level platform statistics for the admin dashboard.
 */
export async function getStats(): Promise<ApiResponse<PlatformStats>> {
  const { data } = await apiClient.get<ApiResponse<PlatformStats>>(
    '/api/v1/admin/stats',
  )
  return data
}

/**
 * Fetch the list of chef profiles awaiting admin review/approval.
 */
export async function getPendingApprovals(): Promise<
  ApiResponse<ChefProfile[]>
> {
  const { data } = await apiClient.get<ApiResponse<ChefProfile[]>>(
    '/api/v1/admin/pending-approvals',
  )
  return data
}

/**
 * Approve a chef's registration. Wrapper over the shared chef endpoint.
 */
export async function approveChef(
  chefId: string,
): Promise<ApiResponse<ChefProfile>> {
  const { data } = await apiClient.patch<ApiResponse<ChefProfile>>(
    `/api/v1/admin/chefs/${chefId}/approve`,
  )
  return data
}

/**
 * Reject a chef's registration with an optional reason.
 */
export async function rejectChef(
  chefId: string,
  payload: RejectChefRequest = {},
): Promise<ApiResponse<ChefProfile>> {
  const { data } = await apiClient.patch<ApiResponse<ChefProfile>>(
    `/api/v1/admin/chefs/${chefId}/reject`,
    payload,
  )
  return data
}

/**
 * Suspend a user account so they can no longer log in or make bookings.
 */
export async function suspendUser(userId: string): Promise<ApiResponse<User>> {
  const { data } = await apiClient.patch<ApiResponse<User>>(
    `/api/v1/admin/users/${userId}/suspend`,
  )
  return data
}

/**
 * Lift the suspension from a user account.
 */
export async function unsuspendUser(
  userId: string,
): Promise<ApiResponse<User>> {
  const { data } = await apiClient.patch<ApiResponse<User>>(
    `/api/v1/admin/users/${userId}/unsuspend`,
  )
  return data
}

/**
 * Fetch aggregated revenue data with optional date-range filtering.
 */
export async function getRevenue(params?: {
  startDate?: string
  endDate?: string
}): Promise<ApiResponse<RevenueData>> {
  const { data } = await apiClient.get<ApiResponse<RevenueData>>(
    '/api/v1/admin/revenue',
    { params },
  )
  return data
}

/**
 * Retrieve a paginated list of all payment transactions.
 */
export async function getTransactions(
  params: GetTransactionsParams = {},
): Promise<PaginatedResponse<Payment>> {
  const { data } = await apiClient.get<PaginatedResponse<Payment>>(
    '/api/v1/admin/transactions',
    { params },
  )
  return data
}

/**
 * Fetch a time-ordered activity feed of recent platform events.
 */
export async function getActivityFeed(params?: {
  page?: number
  limit?: number
}): Promise<PaginatedResponse<ActivityItem>> {
  const { data } = await apiClient.get<PaginatedResponse<ActivityItem>>(
    '/api/v1/admin/activity',
    { params },
  )
  return data
}
