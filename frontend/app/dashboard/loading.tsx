import { Skeleton } from '@/components/ui/skeleton'

// ── Reusable skeleton pieces ──────────────────────────────────────────────────

function StatCardSkeleton() {
  return (
    <div className="rounded-2xl border border-border bg-white p-5 flex flex-col gap-3 shadow-card">
      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-11 w-11 rounded-full" />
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
      {/* Hero skeleton */}
      <div className="surface-mint rounded-3xl border border-primary-100 p-6 sm:p-10 flex flex-col gap-3">
        <Skeleton className="h-9 w-64 sm:w-96" />
        <Skeleton className="h-4 w-56" />
        <Skeleton className="mt-2 h-11 w-36 rounded-full" />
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
        <div className="lg:col-span-2 rounded-2xl border border-border bg-white shadow-card">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-8 w-20 rounded-full" />
          </div>
          <div className="divide-y divide-border px-5">
            <ListItemSkeleton />
            <ListItemSkeleton />
            <ListItemSkeleton />
            <ListItemSkeleton />
          </div>
        </div>

        {/* Side panel */}
        <div className="rounded-2xl border border-border bg-white shadow-card">
          <div className="border-b border-border px-5 py-4">
            <Skeleton className="h-5 w-28" />
          </div>
          <div className="flex flex-col gap-2.5 p-5">
            <Skeleton className="h-10 w-full rounded-full" />
            <Skeleton className="h-10 w-full rounded-full" />
            <Skeleton className="h-10 w-full rounded-full" />
          </div>
        </div>
      </div>
    </div>
  )
}
