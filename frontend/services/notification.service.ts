import apiClient from '@/lib/axios'
import type { ApiResponse, PaginatedResponse, Notification } from '@/types'

// ── DTOs ──────────────────────────────────────────────────────────────────────

export interface GetNotificationsParams {
  page?: number
  limit?: number
  isRead?: boolean
}

// ── Service functions ─────────────────────────────────────────────────────────

/**
 * Retrieve paginated notifications for the authenticated user.
 * Pass `isRead: false` to fetch only unread notifications.
 */
export async function getNotifications(
  params: GetNotificationsParams = {},
): Promise<PaginatedResponse<Notification>> {
  const { data } = await apiClient.get<PaginatedResponse<Notification>>(
    '/api/v1/notifications',
    { params },
  )
  return data
}

/**
 * Mark a single notification as read by its ID.
 */
export async function markAsRead(
  notificationId: string,
): Promise<ApiResponse<Notification>> {
  const { data } = await apiClient.patch<ApiResponse<Notification>>(
    `/api/v1/notifications/${notificationId}/read`,
  )
  return data
}

/**
 * Mark every unread notification for the authenticated user as read.
 */
export async function markAllAsRead(): Promise<
  ApiResponse<{ updated: number }>
> {
  const { data } = await apiClient.patch<ApiResponse<{ updated: number }>>(
    '/api/v1/notifications/read-all',
  )
  return data
}

/**
 * Fetch the count of unread notifications.
 * Useful for badge indicators without loading full notification list.
 */
export async function getUnreadCount(): Promise<
  ApiResponse<{ count: number }>
> {
  const { data } = await apiClient.get<ApiResponse<{ count: number }>>(
    '/api/v1/notifications/unread-count',
  )
  return data
}
