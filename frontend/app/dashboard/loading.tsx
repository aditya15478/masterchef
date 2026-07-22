import { Skeleton } from '@/components/ui/skeleton'

// ── Reusable skeleton pieces ──────────────────────────────────────────────────

function StatCardSkeleton() {
  return (
    <div className="rounded-lg border border-brand-border bg-card p-5 flex flex-col gap-3 shadow-card">
      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-8 w-8 rounded-md" />
      </div>
      <Skeleton className="h-8 w-24" />
      <Skeleton className="h-3.5 w-36" />
    </div>
  )
}

function ListItemSkeleton() {
  return (
    <div className="flex items-center gap-3 py-3 px-1">
      <Skeleton className="h-9 w-9 rounded-full shrink-0" />
      <div className="flex-1 flex flex-col gap-1.5">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-3 w-32" />
      </div>
      <Skeleton className="h-6 w-16 rounded-full" />
    </div>
  )
}

// ── Dashboard loading skeleton ────────────────────────────────────────────────

export default function DashboardLoading() {
  return (
    <div className="flex flex-col gap-8 animate-fade-in">
      {/* Page header skeleton */}
      <div className="flex flex-col gap-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-64" />
      </div>

      {/* Stats row */}
      <section aria-label="Loading statistics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <StatCardSkeleton />
          <StatCardSkeleton />
          <StatCardSkeleton />
        </div>
      </section>

      {/* Content grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main list */}
        <div className="lg:col-span-2 rounded-lg border border-brand-border bg-card shadow-card">
          <div className="flex items-center justify-between border-b border-brand-border px-5 py-4">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-8 w-20 rounded" />
          </div>
          <div className="divide-y divide-brand-border px-5">
            <ListItemSkeleton />
            <ListItemSkeleton />
            <ListItemSkeleton />
            <ListItemSkeleton />
          </div>
        </div>

        {/* Side panel */}
        <div className="rounded-lg border border-brand-border bg-card shadow-card">
          <div className="border-b border-brand-border px-5 py-4">
            <Skeleton className="h-5 w-28" />
          </div>
          <div className="flex flex-col gap-2.5 p-5">
            <Skeleton className="h-10 w-full rounded" />
            <Skeleton className="h-10 w-full rounded" />
            <Skeleton className="h-10 w-full rounded" />
          </div>
        </div>
      </div>
    </div>
  )
}
