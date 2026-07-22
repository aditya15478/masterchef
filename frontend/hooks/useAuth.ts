'use client'

import { useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/auth.store'
import { apiClient } from '@/lib/axios'
import type { User } from '@/types'
import type { AuthUser } from '@/store/auth.store'

// ── Types ─────────────────────────────────────────────────────

interface LoginCredentials {
  email: string
  password: string
}

interface LoginResponse {
  user: AuthUser
  accessToken: string
}

// ── Hook ──────────────────────────────────────────────────────

/**
 * useAuth
 *
 * Thin wrapper around the auth store that:
 * - exposes the current user and authentication state
 * - provides login / logout actions with API calls
 * - provides checkAuth to verify the current session with the server
 */
export function useAuth() {
  const router = useRouter()
  const { user, isAuthenticated, isHydrated, setAuth, clearAuth } =
    useAuthStore()

  // ── login ─────────────────────────────────────────────────

  const login = useCallback(
    async (credentials: LoginCredentials): Promise<void> => {
      const { data } = await apiClient.post<LoginResponse>(
        '/api/v1/auth/login',
        credentials,
      )
      setAuth(data.user, data.accessToken)
    },
    [setAuth],
  )

  // ── logout ────────────────────────────────────────────────

  const logout = useCallback(async (): Promise<void> => {
    try {
      await apiClient.post('/api/v1/auth/logout')
    } catch {
      // best-effort: always clear local state even if the server call fails
    } finally {
      clearAuth()
      router.push('/login')
    }
  }, [clearAuth, router])

  // ── checkAuth ─────────────────────────────────────────────
  // Validates the current session against the server and refreshes
  // the stored user object (e.g. after a profile update).

  const checkAuth = useCallback(async (): Promise<boolean> => {
    try {
      const { data } = await apiClient.get<{ user: AuthUser; accessToken: string }>(
        '/api/v1/auth/me',
      )
      setAuth(data.user, data.accessToken)
      return true
    } catch {
      clearAuth()
      return false
    }
  }, [setAuth, clearAuth])

  return {
    user,
    isAuthenticated,
    isHydrated,
    login,
    logout,
    checkAuth,
  }
}
