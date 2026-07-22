import { create } from 'zustand'
import { TOKEN_KEY, setAccessToken, removeAccessToken } from '@/lib/axios'

export type UserRole = 'ADMIN' | 'CHEF' | 'USER'

export interface AuthUser {
  id: string
  name: string
  email: string
  phone: string | null
  role: UserRole
  profileImage: string | null
  isVerified: boolean
}

interface AuthState {
  user: AuthUser | null
  accessToken: string | null
  isAuthenticated: boolean
  isHydrated: boolean
}

interface AuthActions {
  /** Restore auth state from localStorage on client mount. */
  hydrateFromStorage: () => void
  /** Called after a successful login or token refresh. */
  setAuth: (user: AuthUser, accessToken: string) => void
  /** Clear all auth state (logout). */
  clearAuth: () => void
  /** Update the in-memory user object (e.g. after a profile update). */
  updateUser: (partial: Partial<AuthUser>) => void
}

const USER_KEY = 'cod_user'

function persistUser(user: AuthUser): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

function clearPersistedUser(): void {
  if (typeof window === 'undefined') return
  localStorage.removeItem(USER_KEY)
}

function readPersistedUser(): AuthUser | null {
  if (typeof window === 'undefined') return null
  const raw = localStorage.getItem(USER_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as AuthUser
  } catch {
    return null
  }
}

export const useAuthStore = create<AuthState & AuthActions>((set) => ({
  // ── Initial state ──────────────────────────────────────────────────────────
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isHydrated: false,

  // ── Actions ────────────────────────────────────────────────────────────────
  hydrateFromStorage: () => {
    const token = typeof window !== 'undefined'
      ? localStorage.getItem(TOKEN_KEY)
      : null
    const user = readPersistedUser()

    if (token && user) {
      set({
        user,
        accessToken: token,
        isAuthenticated: true,
        isHydrated: true,
      })
    } else {
      set({ isHydrated: true })
    }
  },

  setAuth: (user: AuthUser, accessToken: string) => {
    setAccessToken(accessToken)
    persistUser(user)
    set({ user, accessToken, isAuthenticated: true })
  },

  clearAuth: () => {
    removeAccessToken()
    clearPersistedUser()
    set({ user: null, accessToken: null, isAuthenticated: false })
  },

  updateUser: (partial: Partial<AuthUser>) => {
    set((state) => {
      if (!state.user) return state
      const updated = { ...state.user, ...partial }
      persistUser(updated)
      return { user: updated }
    })
  },
}))

/** Convenience selector — returns the current user's role or null. */
export function useCurrentRole(): UserRole | null {
  return useAuthStore((s) => s.user?.role ?? null)
}

/** Returns true when the user is authenticated and their role matches. */
export function useHasRole(...roles: UserRole[]): boolean {
  const role = useCurrentRole()
  if (!role) return false
  return roles.includes(role)
}
