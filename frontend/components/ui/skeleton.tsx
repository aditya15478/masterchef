import { cn } from '@/lib/utils'

// ── Skeleton ──────────────────────────────────────────────────

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'animate-pulse rounded bg-brand-muted',
        className,
      )}
      {...props}
    />
  )
}

export { Skeleton }
