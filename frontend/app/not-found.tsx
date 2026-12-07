import * as React from 'react'
import Link from 'next/link'
import { ChefHat, ArrowLeft } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 bg-dots px-4 text-center">
      {/* Illustration */}
      <div className="flex h-24 w-24 items-center justify-center rounded-full bg-primary-100 ring-8 ring-primary-50">
        <ChefHat className="h-10 w-10 text-primary" aria-hidden="true" />
      </div>

      {/* Copy */}
      <div className="space-y-2">
        <p className="gradient-text font-display text-8xl font-extrabold tabular-nums tracking-tight">
          404
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">Page not found</h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
          Head back to the dashboard.
        </p>
      </div>

      {/* Back link */}
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white shadow-card-md hover:bg-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to dashboard
      </Link>
    </div>
  )
}
