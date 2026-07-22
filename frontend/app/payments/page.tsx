'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { IndianRupee, TrendingUp, Wallet, CreditCard } from 'lucide-react'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { PaymentCard } from '@/components/payments/PaymentCard'
import { StatsCard } from '@/components/dashboard/StatsCard'
import { Pagination } from '@/components/common/Pagination'
import { EmptyState } from '@/components/common/EmptyState'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useAuthStore } from '@/store/auth.store'
import { useToast } from '@/hooks/useToast'
import { apiClient } from '@/lib/axios'
import { PaymentStatus, Role } from '@/types'
import type { Payment, PaginatedResponse } from '@/types'

// ── Earnings summary type ─────────────────────────────────────

interface EarningsSummary {
  totalEarnings: number
  pendingPayout: number
  thisMonthEarnings: number
  totalBookings: number
}

const LIMIT = 15

// ── PaymentsPage ──────────────────────────────────────────────

export default function PaymentsPage() {
  const router = useRouter()
  const { user, isAuthenticated, isHydrated, hydrateFromStorage } = useAuthStore()
  const { toast } = useToast()

  React.useEffect(() => { hydrateFromStorage() }, [hydrateFromStorage])

  React.useEffect(() => {
    if (isHydrated && !isAuthenticated) router.replace('/login')
  }, [isHydrated, isAuthenticated, router])

  const [payments, setPayments]   = React.useState<Payment[]>([])
  const [loading, setLoading]     = React.useState(true)
  const [page, setPage]           = React.useState(1)
  const [totalPages, setTotalPages] = React.useState(1)
  const [statusFilter, setStatusFilter] = React.useState<PaymentStatus | 'ALL'>('ALL')
  const [summary, setSummary]     = React.useState<EarningsSummary | null>(null)

  const isChef  = user?.role === Role.CHEF
  const isAdmin = user?.role === Role.ADMIN

  // ── Fetch ─────────────────────────────────────────────────────

  const fetchPayments = React.useCallback(async (status: PaymentStatus | 'ALL', pg: number) => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(pg), limit: String(LIMIT) })
      if (status !== 'ALL') params.set('status', status)

      const endpoint = isAdmin ? '/api/v1/payments' : '/api/v1/payments/my'
      const { data } = await apiClient.get<PaginatedResponse<Payment>>(
        `${endpoint}?${params.toString()}`,
      )
      setPayments(data.data)
      setTotalPages(data.totalPages)
    } catch {
      toast({ title: 'Failed to load payments', variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }, [isAdmin, toast])

  // Fetch chef earnings summary
  React.useEffect(() => {
    if (!isChef) return
    apiClient
      .get<{ data: EarningsSummary }>('/api/v1/chefs/earnings')
      .then(({ data }) => setSummary(data.data))
      .catch(() => null)
  }, [isChef])

  React.useEffect(() => {
    fetchPayments(statusFilter, page)
  }, [statusFilter, page, fetchPayments])

  const perspective = (user?.role ?? 'USER') as 'USER' | 'CHEF' | 'ADMIN'

  if (!isHydrated || !user) return null

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {isChef ? 'Earnings' : isAdmin ? 'All Transactions' : 'Payment History'}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {isChef
              ? 'Your earnings and payout history.'
              : isAdmin
              ? 'All platform transactions with filters.'
              : 'Your transaction history.'}
          </p>
        </div>

        {/* Chef earnings summary — always shown, skeleton while loading */}
        {isChef && (
          <>
            {/* Hero total earnings banner */}
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary-700 via-primary-600 to-secondary-600 text-white p-5 shadow-lg">
              <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/5 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-8 right-24 h-32 w-32 rounded-full bg-white/5 blur-2xl" />
              <p className="text-xs font-semibold uppercase tracking-wider text-green-200 mb-1">Total Earnings Till Date</p>
              {summary ? (
                <p className="text-4xl font-extrabold tabular-nums tracking-tight">
                  ₹{summary.totalEarnings.toLocaleString('en-IN')}
                </p>
              ) : (
                <div className="h-10 w-36 rounded-lg bg-white/20 animate-pulse mt-1" />
              )}
              <p className="text-xs text-green-100/70 mt-2">Across all completed bookings on the platform</p>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <StatsCard
                title="This Month"
                value={summary ? `₹${summary.thisMonthEarnings.toLocaleString('en-IN')}` : '—'}
                icon={TrendingUp}
                accent="green"
              />
              <StatsCard
                title="Pending Payout"
                value={summary ? `₹${summary.pendingPayout.toLocaleString('en-IN')}` : '—'}
                icon={Wallet}
                accent="amber"
              />
              <StatsCard
                title="Paid Bookings"
                value={summary ? summary.totalBookings.toLocaleString('en-IN') : '—'}
                icon={CreditCard}
                accent="blue"
                className="col-span-2 sm:col-span-1"
              />
            </div>
          </>
        )}

        {/* Filters */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            Showing transactions
          </p>
          <div className="flex items-center gap-3">
            <Select
              value={statusFilter}
              onValueChange={(v) => {
                setStatusFilter(v as PaymentStatus | 'ALL')
                setPage(1)
              }}
            >
              <SelectTrigger className="w-40 h-9 text-sm" aria-label="Filter by status">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All statuses</SelectItem>
                {Object.values(PaymentStatus).map((s) => (
                  <SelectItem key={s} value={s}>
                    {s.charAt(0) + s.slice(1).toLowerCase()}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex justify-center py-20">
            <LoadingSpinner />
          </div>
        ) : payments.length === 0 ? (
          <EmptyState
            icon={CreditCard}
            title="No transactions found"
            description="Payments will appear here after bookings are completed."
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {payments.map((p) => (
                <PaymentCard key={p.id} payment={p} perspective={perspective} />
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
