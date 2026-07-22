import apiClient from '@/lib/axios'
import type { ApiResponse, PaginatedResponse, User, UserAddress } from '@/types'

// ── DTOs ──────────────────────────────────────────────────────────────────────

export interface GetUsersParams {
  page?: number
  limit?: number
  role?: 'USER' | 'CHEF' | 'ADMIN'
  search?: string
}

export interface UpdateProfileRequest {
  name?: string
  phone?: string
}

export interface AddAddressRequest {
  latitude: number
  longitude: number
  address: string
  city: string
  state: string
  country: string
}

export type UpdateAddressRequest = Partial<AddAddressRequest>

export interface UploadProfileImageResponse {
  profileImage: string
}

// ── Service functions ─────────────────────────────────────────────────────────

/**
 * Fetch a paginated list of all users. Admin only.
 */
export async function getUsers(
  params: GetUsersParams = {},
): Promise<PaginatedResponse<User>> {
  const { data } = await apiClient.get<PaginatedResponse<User>>(
    '/api/v1/users',
    { params },
  )
  return data
}

/**
 * Fetch a single user by their ID. Admin only.
 */
export async function getUserById(userId: string): Promise<ApiResponse<User>> {
  const { data } = await apiClient.get<ApiResponse<User>>(
    `/api/v1/users/${userId}`,
  )
  return data
}

/**
 * Update the authenticated user's own profile fields.
 */
export async function updateProfile(
  payload: UpdateProfileRequest,
): Promise<ApiResponse<User>> {
  const { data } = await apiClient.patch<ApiResponse<User>>(
    '/api/v1/users/profile',
    payload,
  )
  return data
}

/**
 * Upload a new profile image for the authenticated user.
 * Expects a File object; the service wraps it in FormData.
 */
export async function uploadProfileImage(
  file: File,
): Promise<ApiResponse<UploadProfileImageResponse>> {
  const form = new FormData()
  form.append('image', file)

  const { data } = await apiClient.post<
    ApiResponse<UploadProfileImageResponse>
  >('/api/v1/users/profile/image', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

/**
 * Retrieve all saved addresses for the authenticated user.
 */
export async function getAddresses(): Promise<ApiResponse<UserAddress[]>> {
  const { data } = await apiClient.get<ApiResponse<UserAddress[]>>(
    '/api/v1/users/addresses',
  )
  return data
}

/**
 * Add a new address for the authenticated user.
 */
export async function addAddress(
  payload: AddAddressRequest,
): Promise<ApiResponse<UserAddress>> {
  const { data } = await apiClient.post<ApiResponse<UserAddress>>(
    '/api/v1/users/addresses',
    payload,
  )
  return data
}

/**
 * Update an existing address by ID.
 */
export async function updateAddress(
  addressId: string,
  payload: UpdateAddressRequest,
): Promise<ApiResponse<UserAddress>> {
  const { data } = await apiClient.patch<ApiResponse<UserAddress>>(
    `/api/v1/users/addresses/${addressId}`,
    payload,
  )
  return data
}

/**
 * Delete an address by ID.
 */
export async function deleteAddress(
  addressId: string,
): Promise<ApiResponse<null>> {
  const { data } = await apiClient.delete<ApiResponse<null>>(
    `/api/v1/users/addresses/${addressId}`,
  )
  return data
}

/**
 * Suspend a user account. Admin only.
 */
export async function suspendUser(
  userId: string,
): Promise<ApiResponse<User>> {
  const { data } = await apiClient.post<ApiResponse<User>>(
    `/api/v1/users/${userId}/suspend`,
  )
  return data
}

/**
 * Lift a suspension from a user account. Admin only.
 */
export async function unsuspendUser(
  userId: string,
): Promise<ApiResponse<User>> {
  const { data } = await apiClient.post<ApiResponse<User>>(
    `/api/v1/users/${userId}/unsuspend`,
  )
  return data
}
