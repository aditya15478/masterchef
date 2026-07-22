import * as React from 'react'
import Link from 'next/link'
import { ChefHat, ArrowLeft } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 px-4 text-center">
      {/* Illustration */}
      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
        <ChefHat className="h-10 w-10 text-primary" aria-hidden="true" />
      </div>

      {/* Copy */}
      <div className="space-y-2">
        <p className="text-7xl font-extrabold tabular-nums tracking-tight text-foreground">
          404
        </p>
        <h1 className="text-2xl font-semibold text-foreground">Page not found</h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
          Head back to the dashboard.
        </p>
      </div>

      {/* Back link */}
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to dashboard
      </Link>
    </div>
  )
}
