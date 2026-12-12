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
  /** Active view mode for ADMIN super-users ('ADMIN' | 'USER' | 'CHEF'). */
  adminView: UserRole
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
  /** Switch active perspective when logged in as ADMIN. */
  setAdminView: (view: UserRole) => void
}

const USER_KEY = 'cod_user'
const ADMIN_VIEW_KEY = 'cod_admin_view'

function persistAdminView(view: UserRole): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(ADMIN_VIEW_KEY, view)
}

function readAdminView(): UserRole {
  if (typeof window === 'undefined') return 'ADMIN'
  const raw = localStorage.getItem(ADMIN_VIEW_KEY)
  if (raw === 'ADMIN' || raw === 'USER' || raw === 'CHEF') return raw
  return 'ADMIN'
}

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
  adminView: 'ADMIN',

  // ── Actions ────────────────────────────────────────────────────────────────
  hydrateFromStorage: () => {
    const token = typeof window !== 'undefined'
      ? localStorage.getItem(TOKEN_KEY)
      : null
    const user = readPersistedUser()
    const adminView = user?.role === 'ADMIN' ? readAdminView() : (user?.role ?? 'ADMIN')

    if (token && user) {
      set({
        user,
        accessToken: token,
        isAuthenticated: true,
        isHydrated: true,
        adminView,
      })
    } else {
      set({ isHydrated: true })
    }
  },

  setAuth: (user: AuthUser, accessToken: string) => {
    setAccessToken(accessToken)
    persistUser(user)
    const defaultView: UserRole = user.role === 'ADMIN' ? 'ADMIN' : user.role
    persistAdminView(defaultView)
    set({ user, accessToken, isAuthenticated: true, adminView: defaultView })
  },

  clearAuth: () => {
    removeAccessToken()
    clearPersistedUser()
    if (typeof window !== 'undefined') localStorage.removeItem(ADMIN_VIEW_KEY)
    set({ user: null, accessToken: null, isAuthenticated: false, adminView: 'ADMIN' })
  },

  setAdminView: (view: UserRole) => {
    persistAdminView(view)
    set({ adminView: view })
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

/**
 * Returns the effective UI role: for ADMIN users, reflects the active
 * Super Admin view switcher ('ADMIN' | 'USER' | 'CHEF'); for all others,
 * returns their actual role.
 */
export function useEffectiveRole(): UserRole | null {
  return useAuthStore((s) => {
    if (!s.user) return null
    return s.user.role === 'ADMIN' ? s.adminView : s.user.role
  })
}

/** Returns true when the user is authenticated and their role matches. */
export function useHasRole(...roles: UserRole[]): boolean {
  const role = useCurrentRole()
  if (!role) return false
  return roles.includes(role)
}
