'use client'

import * as React from 'react'
import Link from 'next/link'
import {
  Calendar,
  IndianRupee,
  ChefHat,
  User,
  ArrowRight,
  Clock,
  Utensils,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { StatusBadge } from '@/components/common/StatusBadge'
import type { Booking } from '@/types'
import { BookingStatus } from '@/types'

// ── Props ─────────────────────────────────────────────────────

interface BookingCardProps {
  booking: Booking
  /** Which side of the marketplace is viewing this card */
  perspective: 'USER' | 'CHEF' | 'ADMIN'
  onAction?: (action: 'accept' | 'reject' | 'cancel' | 'start' | 'complete', bookingId: string) => void
  className?: string
}

// ── Helpers ───────────────────────────────────────────────────

function initials(name: string): string {
  return name.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase()
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

// ── Quick-action matrix ────────────────────────────────────────

function resolveActions(
  status: BookingStatus,
  perspective: BookingCardProps['perspective'],
): Array<{ label: string; action: 'accept' | 'reject' | 'cancel' | 'start' | 'complete'; variant: 'default' | 'destructive' | 'outline' }> {
  if (perspective === 'CHEF') {
    if (status === BookingStatus.PENDING)
      return [
        { label: 'Accept', action: 'accept', variant: 'default' },
        { label: 'Reject', action: 'reject', variant: 'destructive' },
      ]
    if (status === BookingStatus.ACCEPTED)
      return [{ label: 'Start Job', action: 'start', variant: 'default' }]
    if (status === BookingStatus.IN_PROGRESS)
      return [{ label: 'Mark Complete', action: 'complete', variant: 'default' }]
  }
  if (perspective === 'USER') {
    if (status === BookingStatus.PENDING || status === BookingStatus.ACCEPTED)
      return [{ label: 'Cancel', action: 'cancel', variant: 'destructive' }]
  }
  return []
}

// ── BookingCard ───────────────────────────────────────────────

export function BookingCard({ booking, perspective, onAction, className }: BookingCardProps) {
  const otherParty =
    perspective === 'USER'
      ? booking.chef
      : perspective === 'CHEF'
      ? booking.user
      : booking.chef ?? booking.user

  const name = otherParty?.name ?? 'Unknown'
  const actions = resolveActions(booking.bookingStatus, perspective)

  return (
    <Card
      className={cn(
        'group shadow-card hover:shadow-card-md transition-shadow duration-200',
        className,
      )}
    >
      <CardContent className="p-5">
        {/* Top row: avatar + dish + status */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar className="h-10 w-10 shrink-0">
              <AvatarImage src={otherParty?.profileImage ?? undefined} alt={name} />
              <AvatarFallback className="text-sm font-medium">
                {initials(name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">{name}</p>
              <div className="flex items-center gap-1 mt-0.5">
                {perspective === 'USER' ? (
                  <ChefHat className="h-3 w-3 shrink-0 text-muted-foreground" aria-hidden="true" />
                ) : (
                  <User className="h-3 w-3 shrink-0 text-muted-foreground" aria-hidden="true" />
                )}
                <p className="truncate text-xs text-muted-foreground">
                  {perspective === 'USER' ? 'Chef' : 'Customer'}
                </p>
              </div>
            </div>
          </div>
          <StatusBadge status={booking.bookingStatus} className="shrink-0" />
        </div>

        {/* Dish */}
        {booking.request?.dishName && (
          <div className="mt-4 flex items-center gap-2">
            <Utensils className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
            <span className="text-sm font-medium text-foreground">
              {booking.request.dishName}
            </span>
            {booking.request.cuisine && (
              <span className="text-xs text-muted-foreground">
                &middot; {booking.request.cuisine}
              </span>
            )}
          </div>
        )}

        {/* Meta grid */}
        <dl className="mt-3 grid grid-cols-2 gap-2">
          <div className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <dt className="sr-only">Date</dt>
            <dd className="text-xs tabular-nums text-muted-foreground">
              {booking.request?.date ? formatDate(booking.request.date) : formatDate(booking.createdAt)}
            </dd>
          </div>
          <div className="flex items-center gap-1.5">
            <IndianRupee className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <dt className="sr-only">Price</dt>
            <dd className="text-xs font-semibold tabular-nums text-foreground">
              {booking.agreedPrice.toLocaleString('en-IN')}
            </dd>
          </div>
          {booking.request?.time && (
            <div className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <dt className="sr-only">Time</dt>
              <dd className="text-xs text-muted-foreground">{booking.request.time}</dd>
            </div>
          )}
        </dl>

        {/* Actions + Details link */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {actions.map(({ label, action, variant }) => (
            <Button
              key={action}
              size="sm"
              variant={variant}
              onClick={() => onAction?.(action, booking.id)}
              className="h-7 px-3 text-xs"
            >
              {label}
            </Button>
          ))}

          <Link
            href={`/bookings/${booking.id}`}
            className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
          >
            Details
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}
