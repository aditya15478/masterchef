import axios, {
  type AxiosError,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios'

// Set NEXT_PUBLIC_API_URL in frontend/.env.local (local) or the Vercel dashboard (prod).
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? ''
if (!API_URL && typeof window !== 'undefined') {
  // eslint-disable-next-line no-console
  console.error('NEXT_PUBLIC_API_URL is not set: API calls will fail.')
}

/**
 * Keys used for persisting auth tokens in localStorage.
 * Only the access token is stored here; the refresh token lives in an
 * HTTP-only cookie and is never accessible from JavaScript.
 */
export const TOKEN_KEY = 'cod_access_token'

/** Retrieve the stored access token. Safe to call on the server (returns null). */
export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem(TOKEN_KEY)
}

/** Persist the access token after a successful login or token refresh. */
export function setAccessToken(token: string): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(TOKEN_KEY, token)
}

/** Remove the access token (on logout). */
export function removeAccessToken(): void {
  if (typeof window === 'undefined') return
  localStorage.removeItem(TOKEN_KEY)
}

// ─── Axios instance ──────────────────────────────────────────────────────────

export const apiClient = axios.create({
  baseURL: API_URL,
  withCredentials: true, // send the refresh-token cookie on every request
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  timeout: 15_000,
})

// ─── Request interceptor ─────────────────────────────────────────────────────

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig): InternalAxiosRequestConfig => {
    const token = getAccessToken()
    if (token && config.headers) {
      config.headers['Authorization'] = `Bearer ${token}`
    }
    return config
  },
  (error: AxiosError) => Promise.reject(error),
)

// ─── Response interceptor (token refresh + redirect) ─────────────────────────

/**
 * Track whether a token refresh is currently in-flight so multiple
 * concurrent 401s don't each trigger their own refresh request.
 */
let isRefreshing = false
let failedQueue: Array<{
  resolve: (token: string) => void
  reject: (error: unknown) => void
}> = []

function processQueue(error: unknown, token: string | null = null): void {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error)
    } else if (token) {
      prom.resolve(token)
    }
  })
  failedQueue = []
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as AxiosRequestConfig & {
      _retry?: boolean
    }

    // Only attempt a token refresh on 401 responses that haven't already
    // been retried, and that are not themselves the refresh endpoint.
    const isUnauthorised = error.response?.status === 401
    const isRefreshEndpoint = originalRequest.url?.includes('/auth/refresh-token')

    if (!isUnauthorised || originalRequest._retry || isRefreshEndpoint) {
      return Promise.reject(error)
    }

    if (isRefreshing) {
      // Queue the original request until the in-flight refresh resolves.
      return new Promise<string>((resolve, reject) => {
        failedQueue.push({ resolve, reject })
      })
        .then((token) => {
          if (originalRequest.headers) {
            originalRequest.headers['Authorization'] = `Bearer ${token}`
          }
          return apiClient(originalRequest)
        })
        .catch((err) => Promise.reject(err))
    }

    originalRequest._retry = true
    isRefreshing = true

    try {
      // The refresh token is in an HTTP-only cookie – no body needed.
      const { data } = await apiClient.post<{ data: { accessToken: string } }>(
        '/api/v1/auth/refresh-token',
      )

      const newToken = data.data.accessToken
      setAccessToken(newToken)

      // Patch the Authorization header for the retried request.
      if (originalRequest.headers) {
        originalRequest.headers['Authorization'] = `Bearer ${newToken}`
      }

      processQueue(null, newToken)
      return apiClient(originalRequest)
    } catch (refreshError) {
      processQueue(refreshError, null)
      removeAccessToken()

      // Redirect to login; safe-guard for SSR.
      if (typeof window !== 'undefined') {
        window.location.href = '/login?sessionExpired=true'
      }

      return Promise.reject(refreshError)
    } finally {
      isRefreshing = false
    }
  },
)

export default apiClient
