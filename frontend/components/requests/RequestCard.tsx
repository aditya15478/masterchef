'use client'

import * as React from 'react'
import Link from 'next/link'
import {
  Calendar,
  Clock,
  Users,
  IndianRupee,
  Utensils,
  ArrowRight,
  Tag,
  Loader2,
  CheckCircle2,
  XCircle,
  Eye,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { StatusBadge } from '@/components/common/StatusBadge'
import { RequestDetailModal } from '@/components/requests/RequestDetailModal'
import { RequestStatus } from '@/types'
import type { BookingRequest } from '@/types'

// ── Props ─────────────────────────────────────────────────────

interface RequestCardProps {
  request: BookingRequest
  perspective: 'USER' | 'CHEF' | 'ADMIN'
  onAccept?: (request: BookingRequest) => void
  onReject?: (request: BookingRequest) => void
  isActioning?: boolean
  className?: string
}

// ── RequestCard ───────────────────────────────────────────────

export function RequestCard({
  request, perspective, onAccept, onReject, isActioning, className,
}: RequestCardProps) {
  const [showDetails, setShowDetails] = React.useState(false)
  const formattedDate = new Date(request.date).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })

  return (
    <Card
      className={cn(
        'overflow-hidden rounded-2xl border-border/70 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-lg',
        className,
      )}
    >
      <CardContent className="p-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
                <Utensils className="h-4 w-4" aria-hidden="true" />
              </span>
              <h3 className="truncate font-display text-base font-semibold text-foreground">
                {request.dishName}
              </h3>
            </div>
            {request.cuisine && (
              <p className="mt-1 pl-[46px] text-xs text-muted-foreground">{request.cuisine} cuisine</p>
            )}
          </div>
          <StatusBadge status={request.status} className="shrink-0" />
        </div>

        {/* Meta grid */}
        <dl className="mt-4 grid grid-cols-2 gap-2.5 rounded-xl bg-muted p-3">
          <div className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <dt className="sr-only">Date</dt>
            <dd className="text-xs tabular-nums text-muted-foreground">{formattedDate}</dd>
          </div>

          <div className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <dt className="sr-only">Time</dt>
            <dd className="text-xs text-muted-foreground">{request.time}</dd>
          </div>

          <div className="flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <dt className="sr-only">People</dt>
            <dd className="text-xs text-muted-foreground">
              {request.peopleCount} {request.peopleCount === 1 ? 'person' : 'people'}
            </dd>
          </div>

          <div className="flex items-center gap-1.5">
            <IndianRupee className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <dt className="sr-only">Budget</dt>
            <dd className="text-sm font-semibold tabular-nums text-primary-800">
              {request.budget.toLocaleString('en-IN')}
            </dd>
          </div>
        </dl>

        {/* Ingredients */}
        {request.ingredientsList.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <Tag className="h-3 w-3 shrink-0 text-muted-foreground" aria-hidden="true" />
            {request.ingredientsList.slice(0, 5).map((ing) => (
              <span
                key={ing}
                className="rounded-full bg-primary-50 px-2.5 py-0.5 text-xs text-primary-800"
              >
                {ing}
              </span>
            ))}
            {request.ingredientsList.length > 5 && (
              <span className="text-xs text-muted-foreground">
                +{request.ingredientsList.length - 5} more
              </span>
            )}
          </div>
        )}

        {/* Footer actions */}
        {perspective === 'CHEF' ? (
          request.status === RequestStatus.OPEN && (
            <div className="mt-4 flex flex-col gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowDetails(true)}
                className="w-full gap-1.5"
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                Open
              </Button>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  disabled={isActioning}
                  onClick={() => onAccept?.(request)}
                  className="flex-1 gap-1.5"
                >
                  {isActioning ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Accept
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={isActioning}
                  onClick={() => onReject?.(request)}
                  className="flex-1 gap-1.5 text-destructive hover:text-destructive"
                >
                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Reject
                </Button>
              </div>
            </div>
          )
        ) : (
          <div className="mt-4 flex items-center gap-2">
            <Link
              href={`/requests/${request.id}`}
              className="ml-auto inline-flex items-center gap-1 rounded-full bg-primary-50 px-3.5 py-1.5 text-sm font-medium text-primary-800 transition-colors hover:bg-primary-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              View Details
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        )}
      </CardContent>

      {showDetails && (
        <RequestDetailModal
          request={request}
          onClose={() => setShowDetails(false)}
          onAccept={onAccept ? () => { onAccept(request); setShowDetails(false) } : undefined}
          onReject={onReject ? () => { onReject(request); setShowDetails(false) } : undefined}
          isActioning={isActioning}
        />
      )}
    </Card>
  )
}
