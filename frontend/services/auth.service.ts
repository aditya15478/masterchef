import apiClient from '@/lib/axios'
import type { ApiResponse } from '@/types'
import type { AuthUser } from '@/store/auth.store'

// ── Request / Response DTOs ───────────────────────────────────────────────────

export interface LoginRequest {
  email: string
  password: string
  rememberMe?: boolean
}

export interface LoginResponse {
  user: AuthUser
  accessToken: string
}

export interface RegisterRequest {
  name: string
  email: string
  phone?: string
  password: string
  role: 'USER' | 'CHEF'
}

export interface RegisterResponse {
  user: AuthUser
  accessToken: string
}

export interface ForgotPasswordRequest {
  email: string
}

export interface ResetPasswordRequest {
  token: string
  newPassword: string
  confirmPassword: string
}

export interface ChangePasswordRequest {
  oldPassword: string
  newPassword: string
  confirmPassword: string
}

// ── Service functions ─────────────────────────────────────────────────────────

/**
 * Authenticate with email + password.
 * On success the server sets an HTTP-only refresh-token cookie; the access
 * token is returned in the JSON body.
 */
export async function login(
  payload: LoginRequest,
): Promise<ApiResponse<LoginResponse>> {
  const { data } = await apiClient.post<ApiResponse<LoginResponse>>(
    '/api/v1/auth/login',
    payload,
  )
  return data
}

/**
 * Create a new account.
 * Returns the created user and an initial access token.
 */
export async function register(
  payload: RegisterRequest,
): Promise<ApiResponse<RegisterResponse>> {
  const { data } = await apiClient.post<ApiResponse<RegisterResponse>>(
    '/api/v1/auth/register',
    payload,
  )
  return data
}

/**
 * Invalidate the session.
 * Clears the HTTP-only refresh-token cookie on the server.
 */
export async function logout(): Promise<ApiResponse<null>> {
  const { data } = await apiClient.post<ApiResponse<null>>(
    '/api/v1/auth/logout',
  )
  return data
}

/**
 * Exchange the refresh-token cookie for a new access token.
 * Called automatically by the axios interceptor on 401 responses.
 */
export async function refreshToken(): Promise<
  ApiResponse<{ accessToken: string }>
> {
  const { data } = await apiClient.post<
    ApiResponse<{ accessToken: string }>
  >('/api/v1/auth/refresh-token')
  return data
}

/**
 * Trigger a password-reset e-mail for the given address.
 */
export async function forgotPassword(
  payload: ForgotPasswordRequest,
): Promise<ApiResponse<null>> {
  const { data } = await apiClient.post<ApiResponse<null>>(
    '/api/v1/auth/forgot-password',
    payload,
  )
  return data
}

/**
 * Complete the password-reset flow with the e-mailed one-time token.
 */
export async function resetPassword(
  payload: ResetPasswordRequest,
): Promise<ApiResponse<null>> {
  const { data } = await apiClient.post<ApiResponse<null>>(
    '/api/v1/auth/reset-password',
    payload,
  )
  return data
}

/**
 * Change the password for the currently authenticated user.
 */
export async function changePassword(
  payload: ChangePasswordRequest,
): Promise<ApiResponse<null>> {
  const { data } = await apiClient.post<ApiResponse<null>>(
    '/api/v1/auth/change-password',
    payload,
  )
  return data
}

/**
 * Fetch the full profile for the currently authenticated user.
 */
export async function getProfile(): Promise<ApiResponse<AuthUser>> {
  const { data } = await apiClient.get<ApiResponse<AuthUser>>(
    '/api/v1/auth/profile',
  )
  return data
}
