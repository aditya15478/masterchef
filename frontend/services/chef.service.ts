import apiClient from '@/lib/axios'
import type {
  ApiResponse,
  PaginatedResponse,
  ChefProfile,
  AvailabilityStatus,
} from '@/types'

// ── DTOs ──────────────────────────────────────────────────────────────────────

export interface GetChefsParams {
  page?: number
  limit?: number
  cuisine?: string
  minRating?: number
  availability?: AvailabilityStatus
}

export interface SearchChefsParams {
  query: string
  cuisine?: string
  minRating?: number
  page?: number
  limit?: number
}

export interface CreateChefProfileRequest {
  experienceYears: number
  specialties: string[]
  healthCertificate?: string
}

export interface UpdateChefProfileRequest {
  experienceYears?: number
  specialties?: string[]
  healthCertificate?: string
}

export interface SetAvailabilityRequest {
  availabilityStatus: AvailabilityStatus
}

export interface UploadDocumentsResponse {
  documents: string[]
}

export interface ChefEarnings {
  totalEarnings: number
  currentMonthEarnings: number
  pendingPayouts: number
  completedBookings: number
  earningsHistory: Array<{
    month: string
    amount: number
    bookings: number
  }>
}

export interface ApproveRejectRequest {
  reason?: string
}

// ── Service functions ─────────────────────────────────────────────────────────

/**
 * Get a paginated list of all approved chefs.
 */
export async function getChefs(
  params: GetChefsParams = {},
): Promise<PaginatedResponse<ChefProfile>> {
  const { data } = await apiClient.get<PaginatedResponse<ChefProfile>>(
    '/api/v1/chefs',
    { params },
  )
  return data
}

/**
 * Full-text search across chef specialties, name, and cuisine.
 */
export async function searchChefs(
  params: SearchChefsParams,
): Promise<PaginatedResponse<ChefProfile>> {
  const { data } = await apiClient.get<PaginatedResponse<ChefProfile>>(
    '/api/v1/chefs/search',
    { params },
  )
  return data
}

/**
 * Fetch a single chef profile including user details and reviews summary.
 */
export async function getChefById(
  chefId: string,
): Promise<ApiResponse<ChefProfile>> {
  const { data } = await apiClient.get<ApiResponse<ChefProfile>>(
    `/api/v1/chefs/${chefId}`,
  )
  return data
}

/**
 * Get the chef profile for the currently authenticated chef user.
 */
export async function getMyProfile(): Promise<ApiResponse<ChefProfile>> {
  const { data } = await apiClient.get<ApiResponse<ChefProfile>>(
    '/api/v1/chefs/me',
  )
  return data
}

/**
 * Create a chef profile for the authenticated user (CHEF role required).
 */
export async function createProfile(
  payload: CreateChefProfileRequest,
): Promise<ApiResponse<ChefProfile>> {
  const { data } = await apiClient.post<ApiResponse<ChefProfile>>(
    '/api/v1/chefs/profile',
    payload,
  )
  return data
}

/**
 * Update the authenticated chef's own profile fields.
 */
export async function updateProfile(
  payload: UpdateChefProfileRequest,
): Promise<ApiResponse<ChefProfile>> {
  const { data } = await apiClient.put<ApiResponse<ChefProfile>>(
    '/api/v1/chefs/profile',
    payload,
  )
  return data
}

/**
 * Set the chef's current availability status.
 */
export async function setAvailability(
  payload: SetAvailabilityRequest,
): Promise<ApiResponse<ChefProfile>> {
  const { data } = await apiClient.patch<ApiResponse<ChefProfile>>(
    '/api/v1/chefs/availability',
    payload,
  )
  return data
}

/**
 * Upload one or more verification documents (PDF / image).
 * Wraps files in FormData automatically.
 */
export async function uploadDocuments(
  files: File[],
): Promise<ApiResponse<UploadDocumentsResponse>> {
  const form = new FormData()
  files.forEach((file) => form.append('documents', file))

  const { data } = await apiClient.post<ApiResponse<UploadDocumentsResponse>>(
    '/api/v1/chefs/documents',
    form,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  )
  return data
}

/**
 * Approve a chef's account, identified by the chef's User ID. Admin only.
 */
export async function approveChef(
  chefUserId: string,
): Promise<ApiResponse<ChefProfile>> {
  const { data } = await apiClient.patch<ApiResponse<ChefProfile>>(
    `/api/v1/admin/chefs/${chefUserId}/approve`,
  )
  return data
}

/**
 * Reject a chef's application with a required reason, identified by the
 * chef's User ID. Admin only.
 */
export async function rejectChef(
  chefUserId: string,
  payload: ApproveRejectRequest,
): Promise<ApiResponse<ChefProfile>> {
  const { data } = await apiClient.patch<ApiResponse<ChefProfile>>(
    `/api/v1/admin/chefs/${chefUserId}/reject`,
    payload,
  )
  return data
}

/**
 * Retrieve the authenticated chef's earnings breakdown.
 */
export async function getEarnings(): Promise<ApiResponse<ChefEarnings>> {
  const { data } = await apiClient.get<ApiResponse<ChefEarnings>>(
    '/api/v1/chefs/earnings',
  )
  return data
}
