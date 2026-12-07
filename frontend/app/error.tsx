'use client'

import * as React from 'react'
import { AlertTriangle, RefreshCw, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

interface ErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

/**
 * Global error boundary — caught by Next.js App Router when a segment throws.
 * Must be a Client Component (uses interactive reset button).
 */
export default function Error({ error, reset }: ErrorProps) {
  React.useEffect(() => {
    // Log to your error reporting service in production
    if (process.env.NODE_ENV === 'production') {
      console.error('[ErrorBoundary]', error)
    }
  }, [error])

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 bg-dots px-4 text-center">
      {/* Icon */}
      <div className="flex h-24 w-24 items-center justify-center rounded-full bg-red-50 ring-8 ring-red-50/60">
        <AlertTriangle className="h-10 w-10 text-red-600" aria-hidden="true" />
      </div>

      {/* Copy */}
      <div className="space-y-2">
        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">Something went wrong</h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          An unexpected error occurred. Try refreshing the page — if the problem
          persists, contact support.
        </p>
        {error.digest && (
          <p className="mt-1 font-mono text-[11px] text-muted-foreground/60">
            Error ID: {error.digest}
          </p>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white shadow-card-md hover:bg-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-colors"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Try again
        </button>

        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-6 py-3 text-sm font-semibold text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to dashboard
        </Link>
      </div>
    </div>
  )
}
