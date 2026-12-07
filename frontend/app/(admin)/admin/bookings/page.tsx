'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  CalendarDays,
  IndianRupee,
  ExternalLink,
  BookOpen,
} from 'lucide-react'

import { useAuthStore } from '@/store/auth.store'
import { useToast } from '@/hooks/useToast'
import { apiClient } from '@/lib/axios'
import { getErrorMessage } from '@/lib/utils'
import { BookingStatus } from '@/types'
import type { Booking, PaginatedResponse } from '@/types'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { EmptyState } from '@/components/common/EmptyState'
import { Pagination } from '@/components/common/Pagination'

// ── Constants ─────────────────────────────────────────────────────────────────

const PAGE_LIMIT = 20

type TabStatus = 'ALL' | BookingStatus

interface Tab {
  label: string
  value: TabStatus
}

const TABS: Tab[] = [
  { label: 'All',         value: 'ALL' },
  { label: 'Pending',     value: BookingStatus.PENDING },
  { label: 'Accepted',    value: BookingStatus.ACCEPTED },
  { label: 'In Progress', value: BookingStatus.IN_PROGRESS },
  { label: 'Completed',   value: BookingStatus.COMPLETED },
  { label: 'Cancelled',   value: BookingStatus.CANCELLED },
]

// ── Status badge config ───────────────────────────────────────────────────────

interface StatusConfig {
  label: string
  className: string
}

const STATUS_CONFIG: Record<BookingStatus, StatusConfig> = {
  [BookingStatus.PENDING]:     { label: 'Pending',     className: 'border-transparent bg-amber-100 text-amber-700 border-amber-200' },
  [BookingStatus.ACCEPTED]:    { label: 'Accepted',    className: 'border-transparent bg-blue-100 text-blue-700 border-blue-200' },
  [BookingStatus.REJECTED]:    { label: 'Rejected',    className: 'border-transparent bg-red-100 text-red-700 border-red-200' },
  [BookingStatus.IN_PROGRESS]: { label: 'In Progress', className: 'border-transparent bg-indigo-100 text-indigo-700 border-indigo-200' },
  [BookingStatus.COMPLETED]:   { label: 'Completed',   className: 'border-transparent bg-green-100 text-green-700 border-green-200' },
  [BookingStatus.CANCELLED]:   { label: 'Cancelled',   className: 'border-transparent bg-red-100 text-red-700 border-red-200' },
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value)
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function shortId(id: string): string {
  return id.slice(0, 8).toUpperCase()
}

// ── StatusBadge ───────────────────────────────────────────────────────────────

function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const cfg = STATUS_CONFIG[status] ?? {
    label: status,
    className: 'border-transparent bg-brand-surface text-foreground',
  }
  return (
    <Badge className={cfg.className}>
      {cfg.label}
    </Badge>
  )
}

// ── BookingsTable ─────────────────────────────────────────────────────────────

interface BookingsTableProps {
  bookings: Booking[]
}

function BookingsTable({ bookings }: BookingsTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[700px] text-sm">
        <thead>
          <tr className="border-b border-brand-border">
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Booking ID
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Customer
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Chef
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Dish
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Status
            </th>
            <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Price
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Date
            </th>
            <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Action
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-brand-border">
          {bookings.map((booking) => (
            <tr
              key={booking.id}
              className="group transition-colors hover:bg-brand-surface"
            >
              {/* Booking ID */}
              <td className="px-4 py-3">
                <span className="font-mono text-xs font-medium text-muted-foreground">
                  {shortId(booking.id)}
                </span>
              </td>

              {/* Customer */}
              <td className="px-4 py-3">
                <span className="font-medium text-foreground">
                  {booking.user?.name ?? '—'}
                </span>
              </td>

              {/* Chef */}
              <td className="px-4 py-3">
                <span className="text-foreground">
                  {booking.chef?.name ?? '—'}
                </span>
              </td>

              {/* Dish */}
              <td className="px-4 py-3 max-w-[160px]">
                <span className="truncate block text-foreground" title={booking.request?.dishName}>
                  {booking.request?.dishName ?? '—'}
                </span>
              </td>

              {/* Status */}
              <td className="px-4 py-3">
                <BookingStatusBadge status={booking.bookingStatus} />
                {booking.bookingStatus === BookingStatus.CANCELLED && booking.cancellationReason && (
                  <p className="mt-1 max-w-[220px] text-xs text-muted-foreground" title={booking.cancellationReason}>
                    <span className="font-semibold text-red-600">Cancelled by {booking.cancelledBy?.toLowerCase()}:</span> {booking.cancellationReason}
                  </p>
                )}
              </td>

              {/* Price */}
              <td className="px-4 py-3 text-right">
                <span className="inline-flex items-center gap-0.5 tabular-nums font-medium text-foreground">
                  <IndianRupee className="h-3.5 w-3.5 text-muted-foreground" />
                  {new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(booking.agreedPrice)}
                </span>
              </td>

              {/* Date */}
              <td className="px-4 py-3">
                <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                  <CalendarDays className="h-3.5 w-3.5 shrink-0" />
                  {formatDate(booking.createdAt)}
                </span>
              </td>

              {/* Action */}
              <td className="px-4 py-3 text-right">
                <Button
                  variant="ghost"
                  size="sm"
                  asChild
                  className="h-7 gap-1.5 text-xs"
                >
                  <Link href={`/bookings/${booking.id}`}>
                    View
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ── Mobile BookingCard ────────────────────────────────────────────────────────

function BookingListItem({ booking }: { booking: Booking }) {
  return (
    <div className="flex flex-col gap-2 p-4 border-b border-brand-border last:border-0">
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-0.5 min-w-0">
          <span className="font-mono text-xs text-muted-foreground">
            #{shortId(booking.id)}
          </span>
          <p className="text-sm font-medium text-foreground truncate">
            {booking.request?.dishName ?? 'Unknown dish'}
          </p>
        </div>
        <BookingStatusBadge status={booking.bookingStatus} />
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span>
          <span className="text-foreground font-medium">Customer: </span>
          {booking.user?.name ?? '—'}
        </span>
        <span>
          <span className="text-foreground font-medium">Chef: </span>
          {booking.chef?.name ?? '—'}
        </span>
        <span className="inline-flex items-center gap-1">
          <IndianRupee className="h-3 w-3" />
          {formatCurrency(booking.agreedPrice)}
        </span>
        <span className="inline-flex items-center gap-1">
          <CalendarDays className="h-3 w-3" />
          {formatDate(booking.createdAt)}
        </span>
      </div>

      <div className="flex justify-end pt-1">
        <Button variant="outline" size="sm" asChild className="h-7 gap-1.5 text-xs">
          <Link href={`/bookings/${booking.id}`}>
            View Details
            <ExternalLink className="h-3 w-3" />
          </Link>
        </Button>
      </div>
    </div>
  )
}

// ── Skeleton rows ─────────────────────────────────────────────────────────────

function TableSkeleton() {
  return (
    <div className="divide-y divide-brand-border">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-3">
          <div className="h-4 w-20 animate-pulse rounded bg-brand-muted" />
          <div className="h-4 w-28 animate-pulse rounded bg-brand-muted" />
          <div className="h-4 w-24 animate-pulse rounded bg-brand-muted" />
          <div className="h-4 w-32 animate-pulse rounded bg-brand-muted flex-1" />
          <div className="h-5 w-20 animate-pulse rounded-full bg-brand-muted" />
          <div className="h-4 w-16 animate-pulse rounded bg-brand-muted ml-auto" />
        </div>
      ))}
    </div>
  )
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function AdminBookingsPage() {
  const router = useRouter()
  const { toast } = useToast()
  const { user, isAuthenticated, isHydrated, hydrateFromStorage } = useAuthStore()

  const [activeTab, setActiveTab] = useState<TabStatus>('ALL')
  const [page, setPage] = useState(1)
  const [bookings, setBookings] = useState<Booking[]>([])
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // ── Hydrate auth on mount ──────────────────────────────────────────────────
  useEffect(() => {
    hydrateFromStorage()
  }, [hydrateFromStorage])

  // ── Admin guard ────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isHydrated) return
    if (!isAuthenticated) {
      router.replace('/login')
      return
    }
    if (user?.role !== 'ADMIN') {
      router.replace('/dashboard')
    }
  }, [isHydrated, isAuthenticated, user, router])

  // ── Fetch bookings ─────────────────────────────────────────────────────────
  const fetchBookings = useCallback(async () => {
    setIsLoading(true)
    setError(null)

    try {
      const params: Record<string, string | number> = {
        page,
        limit: PAGE_LIMIT,
      }
      if (activeTab !== 'ALL') {
        params.status = activeTab
      }

      const { data } = await apiClient.get<PaginatedResponse<Booking>>(
        '/api/v1/bookings',
        { params },
      )

      setBookings(data.data)
      setTotalPages(data.totalPages)
      setTotal(data.total)
    } catch (err: unknown) {
      const message = getErrorMessage(err, 'Failed to load bookings')
      setError(message)
      toast({
        title: 'Error loading bookings',
        description: message,
        variant: 'destructive',
      })
    } finally {
      setIsLoading(false)
    }
  }, [page, activeTab, toast])

  useEffect(() => {
    if (isHydrated && isAuthenticated && user?.role === 'ADMIN') {
      fetchBookings()
    }
  }, [isHydrated, isAuthenticated, user, fetchBookings])

  // ── Tab change resets to page 1 ────────────────────────────────────────────
  const handleTabChange = (tab: TabStatus) => {
    setActiveTab(tab)
    setPage(1)
  }

  // ── Guard: not yet hydrated ────────────────────────────────────────────────
  if (!isHydrated || !user) {
    return null
  }

  // ── Guard: non-admin sees nothing while redirect fires ─────────────────────
  if (user.role !== 'ADMIN') {
    return null
  }

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6 animate-fade-in">

        {/* Page header */}
        <header className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-foreground">
              All Bookings
            </h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Platform-wide booking overview for administrators.
            </p>
          </div>
          {!isLoading && (
            <p className="text-sm text-muted-foreground tabular-nums">
              {total.toLocaleString('en-IN')} booking{total !== 1 ? 's' : ''} total
            </p>
          )}
        </header>

        {/* Tab bar */}
        <div
          role="tablist"
          aria-label="Filter bookings by status"
          className="flex flex-wrap gap-1.5"
        >
          {TABS.map((tab) => (
            <button
              key={tab.value}
              role="tab"
              aria-selected={activeTab === tab.value}
              onClick={() => handleTabChange(tab.value)}
              className={[
                'rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                activeTab === tab.value
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'bg-brand-surface text-muted-foreground hover:text-foreground hover:bg-brand-muted border border-brand-border',
              ].join(' ')}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content card */}
        <Card>
          <CardHeader className="pb-0">
            <CardTitle className="text-sm font-semibold">
              {activeTab === 'ALL'
                ? 'All Bookings'
                : `${TABS.find((t) => t.value === activeTab)?.label} Bookings`}
            </CardTitle>
          </CardHeader>

          <CardContent className="p-0 mt-3">

            {/* Loading state */}
            {isLoading && (
              <div className="flex flex-col items-center justify-center gap-3 py-16">
                <LoadingSpinner size="lg" label="Loading bookings…" />
                <p className="text-sm text-muted-foreground">Loading bookings…</p>
              </div>
            )}

            {/* Error state */}
            {!isLoading && error && (
              <div className="px-6 py-10 text-center">
                <p className="text-sm text-destructive mb-4">{error}</p>
                <Button variant="outline" size="sm" onClick={fetchBookings}>
                  Retry
                </Button>
              </div>
            )}

            {/* Empty state */}
            {!isLoading && !error && bookings.length === 0 && (
              <div className="px-6 py-6">
                <EmptyState
                  icon={BookOpen}
                  title="No bookings found"
                  description={
                    activeTab === 'ALL'
                      ? 'There are no bookings on the platform yet.'
                      : `No bookings with status "${TABS.find((t) => t.value === activeTab)?.label}" found.`
                  }
                  action={
                    activeTab !== 'ALL'
                      ? {
                          label: 'View all bookings',
                          onClick: () => handleTabChange('ALL'),
                          variant: 'outline',
                        }
                      : undefined
                  }
                />
              </div>
            )}

            {/* Desktop table — hidden on small screens */}
            {!isLoading && !error && bookings.length > 0 && (
              <>
                <div className="hidden sm:block">
                  <BookingsTable bookings={bookings} />
                </div>

                {/* Mobile list — visible on small screens */}
                <div className="sm:hidden divide-y divide-brand-border">
                  {bookings.map((booking) => (
                    <BookingListItem key={booking.id} booking={booking} />
                  ))}
                </div>
              </>
            )}

          </CardContent>
        </Card>

        {/* Pagination */}
        {!isLoading && !error && totalPages > 1 && (
          <Pagination
            page={page}
            totalPages={totalPages}
            onPageChange={setPage}
            className="py-2"
          />
        )}

      </div>
    </DashboardLayout>
  )
}
