'use client'

import * as React from 'react'
import { Check, X, Clock, ChefHat, Star, Ban } from 'lucide-react'
import { cn } from '@/lib/utils'
import { BookingStatus } from '@/types'

// ── Types ─────────────────────────────────────────────────────

interface TimelineStep {
  status: BookingStatus
  label: string
  description: string
  icon: React.ElementType
}

interface BookingStatusTimelineProps {
  currentStatus: BookingStatus
  className?: string
}

// ── Step definitions ──────────────────────────────────────────

const STEPS: TimelineStep[] = [
  {
    status: BookingStatus.PENDING,
    label: 'Request Sent',
    description: 'Waiting for chef to respond',
    icon: Clock,
  },
  {
    status: BookingStatus.ACCEPTED,
    label: 'Accepted',
    description: 'Chef confirmed the booking',
    icon: Check,
  },
  {
    status: BookingStatus.IN_PROGRESS,
    label: 'In Progress',
    description: 'Chef is preparing your meal',
    icon: ChefHat,
  },
  {
    status: BookingStatus.COMPLETED,
    label: 'Completed',
    description: 'Service delivered successfully',
    icon: Star,
  },
]

/** Order used to determine which steps are "past" */
const STATUS_ORDER: Record<BookingStatus, number> = {
  [BookingStatus.PENDING]:     0,
  [BookingStatus.ACCEPTED]:    1,
  [BookingStatus.IN_PROGRESS]: 2,
  [BookingStatus.COMPLETED]:   3,
  [BookingStatus.REJECTED]:    1, // terminal — shown as diverge
  [BookingStatus.CANCELLED]:   1, // terminal — shown as diverge
}

const TERMINAL_FAILURE = new Set<BookingStatus>([
  BookingStatus.REJECTED,
  BookingStatus.CANCELLED,
])

// ── BookingStatusTimeline ─────────────────────────────────────

export function BookingStatusTimeline({
  currentStatus,
  className,
}: BookingStatusTimelineProps) {
  const isTerminalFailure = TERMINAL_FAILURE.has(currentStatus)
  const currentOrder = STATUS_ORDER[currentStatus]

  // For cancelled/rejected show a condensed error state after PENDING
  const visibleSteps = isTerminalFailure ? STEPS.slice(0, 2) : STEPS

  return (
    <div className={cn('space-y-0', className)} aria-label="Booking status timeline">
      <ol className="relative">
        {visibleSteps.map((step, idx) => {
          const stepOrder = STATUS_ORDER[step.status]
          const isPast    = stepOrder < currentOrder
          const isCurrent = stepOrder === currentOrder && !isTerminalFailure
          const isLast    = idx === visibleSteps.length - 1

          return (
            <li key={step.status} className="relative flex gap-4 pb-6 last:pb-0">
              {/* Vertical connector line */}
              {!isLast && (
                <div
                  className={cn(
                    'absolute left-[18px] top-9 bottom-0 w-px',
                    isPast ? 'bg-primary/60' : 'bg-border',
                  )}
                  aria-hidden="true"
                />
              )}

              {/* Step icon */}
              <div
                className={cn(
                  'relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 transition-colors duration-200',
                  isPast   && 'border-primary bg-primary text-white',
                  isCurrent && 'border-primary bg-primary/10 text-primary animate-pulse',
                  !isPast && !isCurrent && 'border-border bg-background text-muted-foreground',
                )}
                aria-hidden="true"
              >
                <step.icon className="h-4 w-4" />
              </div>

              {/* Step text */}
              <div className="flex flex-col justify-center min-w-0">
                <p
                  className={cn(
                    'text-sm font-semibold',
                    isPast || isCurrent ? 'text-foreground' : 'text-muted-foreground',
                  )}
                >
                  {step.label}
                </p>
                <p className="text-xs text-muted-foreground">{step.description}</p>
              </div>

              {/* Current marker */}
              {isCurrent && (
                <span className="ml-auto shrink-0 self-center rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                  Current
                </span>
              )}
            </li>
          )
        })}

        {/* Terminal failure step */}
        {isTerminalFailure && (
          <li className="relative flex gap-4">
            <div
              className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-red-400 bg-red-50 text-red-600 dark:bg-red-900/20 dark:border-red-500 dark:text-red-400"
              aria-hidden="true"
            >
              {currentStatus === BookingStatus.REJECTED ? (
                <X className="h-4 w-4" />
              ) : (
                <Ban className="h-4 w-4" />
              )}
            </div>
            <div className="flex flex-col justify-center">
              <p className="text-sm font-semibold text-red-600 dark:text-red-400">
                {currentStatus === BookingStatus.REJECTED ? 'Rejected' : 'Cancelled'}
              </p>
              <p className="text-xs text-muted-foreground">
                {currentStatus === BookingStatus.REJECTED
                  ? 'Chef declined this request'
                  : 'This booking was cancelled'}
              </p>
            </div>
            <span className="ml-auto shrink-0 self-center rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-red-700 dark:bg-red-900/30 dark:text-red-400">
              {currentStatus === BookingStatus.REJECTED ? 'Rejected' : 'Cancelled'}
            </span>
          </li>
        )}
      </ol>
    </div>
  )
}
