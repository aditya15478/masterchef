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
      return [
        { label: 'Start Job', action: 'start', variant: 'default' },
        { label: 'Cancel', action: 'cancel', variant: 'destructive' },
      ]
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
  const accent =
    booking.bookingStatus === BookingStatus.REJECTED || booking.bookingStatus === BookingStatus.CANCELLED
      ? 'bg-red-300'
      : booking.bookingStatus === BookingStatus.PENDING
      ? 'bg-amber-300'
      : booking.bookingStatus === BookingStatus.COMPLETED
      ? 'bg-primary-300'
      : 'bg-primary'

  return (
    <Card
      className={cn(
        'group relative overflow-hidden rounded-2xl border-border bg-white pl-1.5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-md',
        className,
      )}
    >
      <span aria-hidden="true" className={cn('absolute inset-y-0 left-0 w-1.5', accent)} />
      <CardContent className="p-5">
        {/* Top row: avatar + dish + status */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar className="h-11 w-11 shrink-0 ring-2 ring-primary-100">
              <AvatarImage src={otherParty?.profileImage ?? undefined} alt={name} />
              <AvatarFallback className="bg-primary-50 text-sm font-semibold text-primary">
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
        <dl className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-muted/60 p-3">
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
              className="h-8 px-4 text-xs"
            >
              {label}
            </Button>
          ))}

          <Link
            href={`/bookings/${booking.id}`}
            className="ml-auto inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Details
            <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}
