import * as React from 'react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import type { LucideIcon } from 'lucide-react'

// ── Props ─────────────────────────────────────────────────────

interface EmptyStateProps {
  icon?: LucideIcon
  title: string
  description?: string
  action?: {
    label: string
    onClick: () => void
    variant?: React.ComponentProps<typeof Button>['variant']
  }
  className?: string
}

// ── Component ─────────────────────────────────────────────────

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-4 rounded-3xl border border-dashed border-primary-200',
        'bg-muted/60 px-6 py-14 text-center sm:px-8 sm:py-16',
        className,
      )}
    >
      {Icon && (
        <span className="flex h-20 w-20 items-center justify-center rounded-full bg-primary-100 ring-8 ring-primary-50 text-primary-700">
          <Icon className="h-9 w-9" strokeWidth={1.5} aria-hidden="true" />
        </span>
      )}

      <div className="flex flex-col gap-1.5">
        <h3 className="font-display text-lg font-semibold text-foreground">{title}</h3>
        {description && (
          <p className="text-sm text-muted-foreground max-w-[40ch]">
            {description}
          </p>
        )}
      </div>

      {action && (
        <Button
          variant={action.variant ?? 'default'}
          size="sm"
          onClick={action.onClick}
        >
          {action.label}
        </Button>
      )}
    </div>
  )
}
