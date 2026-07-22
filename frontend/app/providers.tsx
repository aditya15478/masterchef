'use client'

import { useState, useEffect, type ReactNode } from 'react'
import {
  QueryClient,
  QueryClientProvider,
  isServer,
} from '@tanstack/react-query'
import { useAuthStore } from '@/store/auth.store'
import { useThemeStore } from '@/store/theme.store'

function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
        refetchOnWindowFocus: false,
        retry: (failureCount, error: unknown) => {
          const status =
            (error as { response?: { status?: number } })?.response?.status
          if (status !== undefined && status >= 400 && status < 500) return false
          return failureCount < 2
        },
      },
      mutations: {
        retry: false,
      },
    },
  })
}

let browserQueryClient: QueryClient | undefined

function getQueryClient(): QueryClient {
  if (isServer) return makeQueryClient()
  if (!browserQueryClient) browserQueryClient = makeQueryClient()
  return browserQueryClient
}

// ── Hydrates auth from localStorage ──────────────────────────────

function AuthHydration(): null {
  const hydrateFromStorage = useAuthStore((s) => s.hydrateFromStorage)
  useEffect(() => { hydrateFromStorage() }, [hydrateFromStorage])
  return null
}

// ── Keeps the <html> dark class in sync with the Zustand store ──

function ThemeHydration(): null {
  const isDark = useThemeStore((s) => s.isDark)
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }, [isDark])
  return null
}

interface ProvidersProps {
  children: ReactNode
}

export function Providers({ children }: ProvidersProps) {
  const queryClient = getQueryClient()
  const [mounted, setMounted] = useState(false)

  useEffect(() => { setMounted(true) }, [])

  return (
    <QueryClientProvider client={queryClient}>
      <AuthHydration />
      <ThemeHydration />
      {mounted ? children : <>{children}</>}
    </QueryClientProvider>
  )
}
