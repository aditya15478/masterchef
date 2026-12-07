'use client'

import * as React from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { StatusBadge } from '@/components/common/StatusBadge'
import type { Booking } from '@/types'

// ── Props ─────────────────────────────────────────────────────

interface RecentBookingsProps {
  bookings: Booking[]
  className?: string
}

// ── Helpers ───────────────────────────────────────────────────

function initials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

// ── RecentBookings ────────────────────────────────────────────

export function RecentBookings({ bookings, className }: RecentBookingsProps) {
  return (
    <Card className={cn('rounded-2xl shadow-card', className)}>
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle className="font-display">Recent Bookings</CardTitle>
        <Link
          href="/bookings"
          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
        >
          View all
          <ArrowRight className="h-3 w-3" aria-hidden="true" />
        </Link>
      </CardHeader>

      <CardContent className="px-6 pb-6 pt-0">
        {bookings.length === 0 ? (
          <p className="rounded-2xl bg-muted py-8 text-center text-sm text-muted-foreground">
            No bookings yet.
          </p>
        ) : (
          <ul className="divide-y divide-border" role="list">
            {bookings.map((booking) => {
              const otherParty = booking.chef ?? booking.user
              const name = otherParty?.name ?? 'Unknown'
              return (
                <li key={booking.id}>
                  <Link
                    href={`/bookings/${booking.id}`}
                    className="flex items-center gap-3 py-3 hover:bg-primary-50/70 -mx-2 px-2 rounded-xl transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Avatar className="h-10 w-10 shrink-0">
                      <AvatarImage
                        src={otherParty?.profileImage ?? undefined}
                        alt={name}
                      />
                      <AvatarFallback className="bg-primary-100 text-xs font-semibold text-primary-700">
                        {initials(name)}
                      </AvatarFallback>
                    </Avatar>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">
                        {booking.request?.dishName ?? 'Booking'}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {name} &middot; {formatDate(booking.createdAt)}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <StatusBadge status={booking.bookingStatus} />
                      <span className="text-xs font-medium tabular-nums text-foreground">
                        ₹{booking.agreedPrice.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
