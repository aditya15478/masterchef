import apiClient from '@/lib/axios'
import type { PaginatedResponse, ApiResponse, ChatMessage } from '@/types'

// ── DTOs ──────────────────────────────────────────────────────────────────────

export interface GetMessagesParams {
  page?: number
  limit?: number
}

export interface SendMessageRequest {
  receiverId: string
  message: string
}

// ── Service functions ─────────────────────────────────────────────────────────

/**
 * Retrieve the message history for a specific booking conversation.
 * Messages are returned in ascending chronological order.
 */
export async function getMessages(
  bookingId: string,
  params: GetMessagesParams = {},
): Promise<PaginatedResponse<ChatMessage>> {
  const { data } = await apiClient.get<PaginatedResponse<ChatMessage>>(
    `/api/v1/chat/booking/${bookingId}`,
    { params },
  )
  return data
}

/**
 * Send a text message within a booking conversation.
 * Real-time delivery happens via Socket.io; this call persists the record.
 */
export async function sendMessage(
  bookingId: string,
  payload: SendMessageRequest,
): Promise<ApiResponse<ChatMessage>> {
  const { data } = await apiClient.post<ApiResponse<ChatMessage>>(
    `/api/v1/chat/booking/${bookingId}`,
    payload,
  )
  return data
}

/**
 * Mark all unread messages in a booking conversation as seen
 * by the currently authenticated user.
 */
export async function markAsRead(
  bookingId: string,
): Promise<ApiResponse<null>> {
  const { data } = await apiClient.patch<ApiResponse<null>>(
    `/api/v1/chat/booking/${bookingId}/read`,
  )
  return data
}
