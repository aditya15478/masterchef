import * as React from 'react'

/**
 * Global loading state — shown by Next.js App Router while a page segment
 * is suspended (e.g. during navigation or data fetching).
 */
export default function Loading() {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/85 backdrop-blur-sm"
      aria-busy="true"
      aria-label="Loading page"
    >
      <div className="flex flex-col items-center gap-4">
        {/* Spinner */}
        <div
          className="h-10 w-10 rounded-full border-4 border-primary-100 border-t-primary animate-spin"
          aria-hidden="true"
        />
        {/* Brand word-mark */}
        <p className="font-display text-base font-semibold text-primary tracking-tight">
          ChefOnDemand
        </p>
      </div>
    </div>
  )
}
