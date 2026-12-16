'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Plus, Utensils } from 'lucide-react'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { RequestCard } from '@/components/requests/RequestCard'
import { Pagination } from '@/components/common/Pagination'
import { EmptyState } from '@/components/common/EmptyState'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { Button } from '@/components/ui/button'
import { useAuthStore, useEffectiveRole } from '@/store/auth.store'
import { useToast } from '@/hooks/useToast'
import { apiClient } from '@/lib/axios'
import { createOffer, getMyBookings } from '@/services/booking.service'
import { BookingStatus, RequestStatus, Role } from '@/types'
import type { BookingRequest, PaginatedResponse } from '@/types'
import { cn } from '@/lib/utils'

// A request only counts as "Matched" once this chef has personally accepted
// it — a booking that's moved past PENDING and hasn't been rejected/cancelled.
const MATCHED_BOOKING_STATUSES: BookingStatus[] = [
  BookingStatus.ACCEPTED,
  BookingStatus.IN_PROGRESS,
  BookingStatus.COMPLETED,
]

// ── Tab config ────────────────────────────────────────────────

const USER_TABS: { label: string; value: RequestStatus | 'ALL' }[] = [
  { label: 'All',     value: 'ALL' },
  { label: 'Matched', value: RequestStatus.ASSIGNED },
]

const CHEF_TABS: { label: string; value: RequestStatus | 'ALL' }[] = [
  { label: 'Open Feed', value: RequestStatus.OPEN },
  { label: 'Matched',   value: RequestStatus.ASSIGNED },
]

const LIMIT = 12

// ── RequestsPage ──────────────────────────────────────────────

export default function RequestsPage() {
  const { user, isAuthenticated, isHydrated, hydrateFromStorage } = useAuthStore()
  const effectiveRole = useEffectiveRole()
  const { toast } = useToast()
  const router = useRouter()

  React.useEffect(() => { hydrateFromStorage() }, [hydrateFromStorage])

  React.useEffect(() => {
    if (isHydrated && !isAuthenticated) router.replace('/login')
  }, [isHydrated, isAuthenticated, router])

  const isChef  = effectiveRole === Role.CHEF
  const isAdmin = effectiveRole === Role.ADMIN
  const tabs    = isChef ? CHEF_TABS : USER_TABS

  const [activeTab, setActiveTab] = React.useState<RequestStatus | 'ALL'>(
    isChef ? RequestStatus.OPEN : 'ALL',
  )

  React.useEffect(() => {
    setActiveTab(isChef ? RequestStatus.OPEN : 'ALL')
    setPage(1)
  }, [isChef])

  const [requests, setRequests]   = React.useState<BookingRequest[]>([])
  const [loading, setLoading]     = React.useState(true)
  const [page, setPage]           = React.useState(1)
  const [totalPages, setTotalPages] = React.useState(1)
  const [actioningId, setActioningId] = React.useState<string | null>(null)

  // ── Fetch ─────────────────────────────────────────────────────

  const fetchRequests = React.useCallback(async (
    status: RequestStatus | 'ALL',
    pg: number,
  ) => {
    setLoading(true)
    try {
      // "Matched" for a chef means requests THIS chef has accepted — that only
      // lives on their own bookings, not the platform-wide /requests list.
      if (isChef && status === RequestStatus.ASSIGNED) {
        const { data, totalPages } = await getMyBookings({ page: pg, limit: LIMIT })
        const matched = data
          .filter((b) => MATCHED_BOOKING_STATUSES.includes(b.bookingStatus))
          .map((b) => b.request)
          .filter((r): r is BookingRequest => Boolean(r))
        setRequests(matched)
        setTotalPages(totalPages)
        return
      }

      const params = new URLSearchParams({ page: String(pg), limit: String(LIMIT) })
      if (status !== 'ALL') params.set('status', status)

      const endpoint = isAdmin
        ? '/api/v1/requests'
        : isChef
        ? '/api/v1/requests/open'
        : '/api/v1/requests/my'

      const { data } = await apiClient.get<PaginatedResponse<BookingRequest>>(
        `${endpoint}?${params.toString()}`,
      )
      setRequests(data.data)
      setTotalPages(data.totalPages)
    } catch {
      toast({ title: 'Failed to load requests', variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }, [isAdmin, isChef, toast])

  React.useEffect(() => {
    fetchRequests(activeTab, page)
  }, [activeTab, page, fetchRequests])

  const handleAccept = async (request: BookingRequest) => {
    setActioningId(request.id)
    try {
      const res = await createOffer({ requestId: request.id, agreedPrice: request.budget })
      const bookingId = res.data?.id ?? ''
      const dish = encodeURIComponent(request.dishName)
      router.push(`/offer-sent?dish=${dish}&price=${request.budget}&bookingId=${bookingId}`)
    } catch {
      toast({ title: 'Could not accept request', variant: 'destructive' })
      setActioningId(null)
    }
  }

  const handleReject = (request: BookingRequest) => {
    setRequests((prev) => prev.filter((r) => r.id !== request.id))
    toast({ title: 'Request skipped', description: `"${request.dishName}" remains open for other chefs.` })
  }

  const perspective = (effectiveRole ?? user?.role ?? 'USER') as 'USER' | 'CHEF' | 'ADMIN'

  if (!isHydrated || !user) return null

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="eyebrow">{isChef ? 'Chef feed' : 'Requests'}</p>
            <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              {isChef ? 'Open Requests' : isAdmin ? 'All Requests' : 'My Requests'}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground sm:text-base">
              {isChef
                ? 'Browse customer requests and accept or reject them.'
                : isAdmin
                ? 'All platform cooking requests.'
                : 'Track your submitted requests and their offers.'}
            </p>
          </div>

          {!isChef && !isAdmin && (
            <Button asChild className="gap-2">
              <Link href="/requests/new">
                <Plus className="h-4 w-4" aria-hidden="true" />
                New Request
              </Link>
            </Button>
          )}
        </div>

        {/* Tab strip */}
        <div
          role="tablist"
          className="flex w-fit max-w-full gap-1 overflow-x-auto scrollbar-hide rounded-full border border-border bg-muted p-1"
          aria-label="Filter requests by status"
        >
          {tabs.map((tab) => (
            <button
              key={tab.value}
              role="tab"
              aria-selected={activeTab === tab.value}
              onClick={() => { setActiveTab(tab.value); setPage(1) }}
              className={cn(
                'shrink-0 whitespace-nowrap rounded-full px-5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                activeTab === tab.value
                  ? 'bg-primary text-primary-foreground shadow-card'
                  : 'text-muted-foreground hover:bg-card hover:text-primary-800',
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
        ) : requests.length === 0 ? (
          <EmptyState
            icon={Utensils}
            title={
              isChef && activeTab === RequestStatus.ASSIGNED
                ? 'No matched requests yet'
                : isChef
                ? 'No open requests right now'
                : 'No requests yet'
            }
            description={
              isChef && activeTab === RequestStatus.ASSIGNED
                ? 'Requests you accept will show up here.'
                : isChef
                ? 'Check back soon for new customer requests.'
                : 'Submit a new request to get started.'
            }
            action={
              !isChef && !isAdmin
                ? { label: 'Create request', onClick: () => { window.location.href = '/requests/new' } }
                : undefined
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {requests.map((r) => (
                <RequestCard
                  key={r.id}
                  request={r}
                  perspective={perspective}
                  onAccept={handleAccept}
                  onReject={handleReject}
                  isActioning={actioningId === r.id}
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
    </DashboardLayout>
  )
}
