'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { BookingCard } from '@/components/bookings/BookingCard'
import { CancelBookingDialog } from '@/components/bookings/CancelBookingDialog'
import { Pagination } from '@/components/common/Pagination'
import { EmptyState } from '@/components/common/EmptyState'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { useAuthStore, useEffectiveRole } from '@/store/auth.store'
import { useToast } from '@/hooks/useToast'
import { apiClient } from '@/lib/axios'
import { BookingStatus, Role } from '@/types'
import type { Booking, PaginatedResponse } from '@/types'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

// ── Tab config ────────────────────────────────────────────────

const USER_TABS: { label: string; value: BookingStatus | 'ALL' }[] = [
  { label: 'All',      value: 'ALL' },
  { label: 'Pending',  value: BookingStatus.PENDING },
  { label: 'Accepted', value: BookingStatus.ACCEPTED },
]

// Chef only sees Accepted, Completed, All (New Offers moved to Home, Active Jobs removed)
const CHEF_TABS: { label: string; value: BookingStatus | 'ALL' }[] = [
  { label: 'Accepted',  value: BookingStatus.ACCEPTED },
  { label: 'Completed', value: BookingStatus.COMPLETED },
  { label: 'All',       value: 'ALL' },
]

const LIMIT = 12

// ── Simple calendar ───────────────────────────────────────────

function BookingCalendar({ acceptedBookings }: { acceptedBookings: Booking[] }) {
  const [viewDate, setViewDate] = React.useState(() => {
    const d = new Date()
    return { year: d.getFullYear(), month: d.getMonth() }
  })

  // Build set of "YYYY-MM-DD" dates that have accepted bookings
  const bookedDates = React.useMemo(() => {
    const set = new Set<string>()
    for (const b of acceptedBookings) {
      if (!b.request?.date) continue
      const d = new Date(b.request.date)
      set.add(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`)
    }
    return set
  }, [acceptedBookings])

  const { year, month } = viewDate
  const monthName = new Date(year, month, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })

  // Days in month, and what day the 1st falls on (0=Sun)
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const todayKey = (() => {
    const d = new Date()
    return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
  })()

  function prevMonth() {
    setViewDate(({ year, month }) => {
      if (month === 0) return { year: year - 1, month: 11 }
      return { year, month: month - 1 }
    })
  }
  function nextMonth() {
    setViewDate(({ year, month }) => {
      if (month === 11) return { year: year + 1, month: 0 }
      return { year, month: month + 1 }
    })
  }

  const dayLabels = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
  const cells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]
  // Pad to complete last week
  while (cells.length % 7 !== 0) cells.push(null)

  return (
    <div className="rounded-3xl border border-border bg-card p-5 shadow-card select-none">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={prevMonth}
          aria-label="Previous month"
          className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-primary-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ChevronLeft className="h-4 w-4 text-muted-foreground" />
        </button>
        <p className="font-display text-base font-semibold text-foreground">{monthName}</p>
        <button
          onClick={nextMonth}
          aria-label="Next month"
          className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-primary-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ChevronRight className="h-4 w-4 text-muted-foreground" />
        </button>
      </div>

      {/* Day-of-week labels */}
      <div className="grid grid-cols-7 mb-1">
        {dayLabels.map((d) => (
          <div key={d} className="py-1 text-center text-[10px] font-semibold uppercase text-muted-foreground">
            {d}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-y-1">
        {cells.map((day, idx) => {
          if (day === null) return <div key={`empty-${idx}`} />
          const key = `${year}-${month}-${day}`
          const isBooked = bookedDates.has(key)
          const isToday = key === todayKey
          return (
            <div
              key={key}
              className="flex items-center justify-center"
            >
              <div
                className={cn(
                  'flex h-8 w-8 items-center justify-center rounded-full text-xs font-medium transition-colors',
                  isBooked && 'bg-primary text-white font-bold shadow-glow',
                  isToday && !isBooked && 'border-2 border-primary text-primary',
                  !isBooked && !isToday && 'text-foreground hover:bg-primary-50',
                )}
              >
                {day}
              </div>
            </div>
          )
        })}
      </div>

      {/* Legend */}
      <div className="mt-4 flex items-center gap-4 border-t border-border pt-3">
        <div className="flex items-center gap-1.5">
          <div className="h-3 w-3 rounded-full bg-primary" />
          <span className="text-xs text-muted-foreground">Booking confirmed</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="h-3 w-3 rounded-full border-2 border-primary" />
          <span className="text-xs text-muted-foreground">Today</span>
        </div>
      </div>
    </div>
  )
}

// ── BookingsPage ──────────────────────────────────────────────

export default function BookingsPage() {
  const router = useRouter()
  const { user, isAuthenticated, isHydrated, hydrateFromStorage } = useAuthStore()
  const effectiveRole = useEffectiveRole()
  const { toast } = useToast()

  React.useEffect(() => { hydrateFromStorage() }, [hydrateFromStorage])

  React.useEffect(() => {
    if (isHydrated && !isAuthenticated) router.replace('/login')
  }, [isHydrated, isAuthenticated, router])

  const isChef = effectiveRole === Role.CHEF
  const isAdminView = effectiveRole === Role.ADMIN

  const [activeTab, setActiveTab] = React.useState<BookingStatus | 'ALL'>(
    isChef ? BookingStatus.ACCEPTED : 'ALL',
  )
  const [bookings, setBookings]     = React.useState<Booking[]>([])
  const [allAccepted, setAllAccepted] = React.useState<Booking[]>([])
  const [loading, setLoading]       = React.useState(true)
  const [page, setPage]             = React.useState(1)
  const [totalPages, setTotalPages] = React.useState(1)

  React.useEffect(() => {
    setActiveTab(isChef ? BookingStatus.ACCEPTED : 'ALL')
    setPage(1)
  }, [isChef])

  const tabs = isChef ? CHEF_TABS : USER_TABS

  // Fetch all accepted bookings for calendar (chef only)
  React.useEffect(() => {
    if (!isChef) return
    apiClient
      .get<PaginatedResponse<Booking>>('/api/v1/bookings/my?status=ACCEPTED&limit=100&perspective=CHEF')
      .then(({ data }) => setAllAccepted(data.data))
      .catch(() => null)
  }, [isChef])

  // ── Fetch ─────────────────────────────────────────────────────

  const fetchBookings = React.useCallback(async (status: BookingStatus | 'ALL', pg: number) => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(pg), limit: String(LIMIT) })
      if (status !== 'ALL') params.set('status', status)

      if (!isAdminView) {
        params.set('perspective', isChef ? 'CHEF' : 'USER')
      }

      const endpoint = isAdminView ? '/api/v1/bookings' : '/api/v1/bookings/my'

      const { data } = await apiClient.get<PaginatedResponse<Booking>>(
        `${endpoint}?${params.toString()}`,
      )
      setBookings(data.data)
      setTotalPages(data.totalPages)
    } catch {
      toast({ title: 'Failed to load bookings', variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }, [isAdminView, isChef, toast])

  React.useEffect(() => {
    fetchBookings(activeTab, page)
  }, [activeTab, page, fetchBookings])

  // ── Action handler ────────────────────────────────────────────

  const [cancelTarget, setCancelTarget] = React.useState<string | null>(null)

  const handleAction = async (
    action: 'accept' | 'reject' | 'cancel' | 'start' | 'complete',
    bookingId: string,
  ) => {
    // Cancelling goes through the confirmation dialog (shows refund / penalty first)
    if (action === 'cancel') {
      setCancelTarget(bookingId)
      return
    }
    const endpoint = `/api/v1/bookings/${bookingId}/${action}`
    try {
      await apiClient.post(endpoint)
      toast({ title: `Booking ${action}ed` })
      fetchBookings(activeTab, page)
      // Refresh calendar data if accepted
      if (action === 'accept' && isChef) {
        apiClient
          .get<PaginatedResponse<Booking>>('/api/v1/bookings/my?status=ACCEPTED&limit=100&perspective=CHEF')
          .then(({ data }) => setAllAccepted(data.data))
          .catch(() => null)
      }
    } catch {
      toast({ title: `Failed to ${action} booking`, variant: 'destructive' })
    }
  }

  const perspective = (effectiveRole ?? user?.role ?? 'USER') as 'USER' | 'CHEF' | 'ADMIN'

  if (!isHydrated || !user) return null

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <p className="eyebrow">{isChef ? 'Schedule' : 'Your sessions'}</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-foreground">Bookings</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {isChef
              ? 'Your confirmed and completed bookings.'
              : isAdminView
              ? 'All platform bookings.'
              : 'Your booking history and upcoming sessions.'}
          </p>
        </div>

        {/* Chef calendar */}
        {isChef && (
          <BookingCalendar acceptedBookings={allAccepted} />
        )}

        {/* Tab strip */}
        <div
          role="tablist"
          className="flex gap-2 overflow-x-auto scrollbar-hide pb-1"
          aria-label="Filter bookings by status"
        >
          {tabs.map((tab) => (
            <button
              key={tab.value}
              role="tab"
              aria-selected={activeTab === tab.value}
              onClick={() => { setActiveTab(tab.value); setPage(1) }}
              className={cn(
                'whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring shrink-0',
                activeTab === tab.value
                  ? 'border-primary bg-primary text-white shadow-card'
                  : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:bg-primary-50 hover:text-primary',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex justify-center py-20">
            <LoadingSpinner />
          </div>
        ) : bookings.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No bookings found"
            description="When bookings appear they'll show up here."
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {bookings.map((b) => (
                <BookingCard
                  key={b.id}
                  booking={b}
                  perspective={perspective}
                  onAction={handleAction}
                />
              ))}
            </div>

            <Pagination
              page={page}
              totalPages={totalPages}
              onPageChange={setPage}
              className="mt-6"
            />
          </>
        )}
      </div>

      <CancelBookingDialog
        bookingId={cancelTarget}
        open={cancelTarget !== null}
        onOpenChange={(o) => { if (!o) setCancelTarget(null) }}
        onCancelled={() => fetchBookings(activeTab, page)}
      />
    </DashboardLayout>
  )
}
