'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { IndianRupee, TrendingUp, CreditCard } from 'lucide-react'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { EmptyState } from '@/components/common/EmptyState'
import { Pagination } from '@/components/common/Pagination'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { useAuthStore } from '@/store/auth.store'
import { useToast } from '@/hooks/useToast'
import { apiClient } from '@/lib/axios'
import { PaymentStatus } from '@/types'
import type { Payment, PaginatedResponse } from '@/types'

// ── Types ─────────────────────────────────────────────────────

interface AdminStats {
  totalRevenue: number
  platformRevenue: number
  totalPayments?: number
  totalBookings: number
  totalUsers: number
  totalChefs: number
  newUsersThisMonth: number
  newBookingsThisMonth: number
  revenueThisMonth: number
  pendingChefApprovals: number
}

type FilterStatus = 'ALL' | PaymentStatus

// ── Helpers ───────────────────────────────────────────────────

const INR = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
})

function formatINR(amount: number): string {
  return INR.format(amount)
}

function formatDate(dateStr: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(dateStr))
}

function truncateId(id: string | null, length = 12): string {
  if (!id) return '—'
  if (id.length <= length) return id
  return `${id.slice(0, length)}…`
}

// ── Status Badge ──────────────────────────────────────────────

const STATUS_STYLE: Record<
  PaymentStatus,
  { label: string; className: string }
> = {
  [PaymentStatus.PENDING]: {
    label: 'Pending',
    className:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800',
  },
  [PaymentStatus.PAID]: {
    label: 'Paid',
    className:
      'bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800',
  },
  [PaymentStatus.FAILED]: {
    label: 'Failed',
    className:
      'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800',
  },
  [PaymentStatus.REFUNDED]: {
    label: 'Refunded',
    className:
      'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800',
  },
}

function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const { label, className } = STATUS_STYLE[status] ?? {
    label: status,
    className: '',
  }
  return (
    <Badge
      variant="outline"
      className={`font-medium text-xs px-2 py-0.5 ${className}`}
    >
      {label}
    </Badge>
  )
}

// ── Filter options ────────────────────────────────────────────

const FILTER_OPTIONS: { value: FilterStatus; label: string }[] = [
  { value: 'ALL', label: 'All Transactions' },
  { value: PaymentStatus.PENDING, label: 'Pending' },
  { value: PaymentStatus.PAID, label: 'Paid' },
  { value: PaymentStatus.FAILED, label: 'Failed' },
  { value: PaymentStatus.REFUNDED, label: 'Refunded' },
]

const PAGE_LIMIT = 20

// ── AdminPaymentsPage ─────────────────────────────────────────

export default function AdminPaymentsPage() {
  const { user } = useAuthStore()
  const router = useRouter()
  const { toast } = useToast()

  const [stats, setStats] = React.useState<AdminStats | null>(null)
  const [payments, setPayments] = React.useState<Payment[]>([])
  const [pagination, setPagination] = React.useState({
    total: 0,
    page: 1,
    totalPages: 1,
  })
  const [page, setPage] = React.useState(1)
  const [statusFilter, setStatusFilter] = React.useState<FilterStatus>('ALL')
  const [loadingStats, setLoadingStats] = React.useState(true)
  const [loadingPayments, setLoadingPayments] = React.useState(true)

  // ── Admin guard ───────────────────────────────────────────────
  React.useEffect(() => {
    if (user && user.role !== 'ADMIN') {
      router.replace('/dashboard')
    }
  }, [user, router])

  // ── Fetch stats on mount ──────────────────────────────────────
  React.useEffect(() => {
    if (user?.role !== 'ADMIN') return

    apiClient
      .get<{ data: AdminStats }>('/api/v1/admin/stats')
      .then((res) => setStats(res.data.data))
      .catch(() =>
        toast({ title: 'Failed to load statistics', variant: 'destructive' }),
      )
      .finally(() => setLoadingStats(false))
  }, [user, toast])

  // ── Fetch payments when page or filter changes ────────────────
  React.useEffect(() => {
    if (user?.role !== 'ADMIN') return

    setLoadingPayments(true)

    const params: Record<string, string | number> = {
      page,
      limit: PAGE_LIMIT,
    }
    if (statusFilter !== 'ALL') {
      params.status = statusFilter
    }

    apiClient
      .get<PaginatedResponse<Payment>>('/api/v1/payments', { params })
      .then((res) => {
        setPayments(res.data.data)
        setPagination({
          total: res.data.total,
          page: res.data.page,
          totalPages: res.data.totalPages,
        })
      })
      .catch(() =>
        toast({ title: 'Failed to load payments', variant: 'destructive' }),
      )
      .finally(() => setLoadingPayments(false))
  }, [user, page, statusFilter, toast])

  // Reset to page 1 when filter changes
  const handleFilterChange = (value: string) => {
    setStatusFilter(value as FilterStatus)
    setPage(1)
  }

  // ── Guard: non-admin ──────────────────────────────────────────
  if (!user || user.role !== 'ADMIN') return null

  // ── Summary values ────────────────────────────────────────────
  const totalRevenue = stats?.totalRevenue ?? 0
  const platformRevenue = stats?.platformRevenue ?? 0
  const totalPaymentsCount = stats?.totalPayments ?? pagination.total

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* ── Page header ─────────────────────────────────────── */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Payments &amp; Transactions
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Monitor all payment activity, revenue, and transaction details across
            the platform.
          </p>
        </div>

        {/* ── Summary cards ───────────────────────────────────── */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {/* Total Revenue */}
          <Card className="shadow-card">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Total Revenue
                </CardTitle>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-green-50 dark:bg-green-900/20">
                  <IndianRupee
                    className="h-4 w-4 text-green-600 dark:text-green-400"
                    aria-hidden="true"
                  />
                </span>
              </div>
            </CardHeader>
            <CardContent>
              {loadingStats ? (
                <div className="h-8 w-32 animate-pulse rounded bg-muted" />
              ) : (
                <>
                  <p className="text-2xl font-bold tabular-nums text-foreground">
                    {formatINR(totalRevenue)}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Gross across all bookings
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          {/* Platform Revenue */}
          <Card className="shadow-card">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Platform Revenue
                </CardTitle>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 dark:bg-blue-900/20">
                  <TrendingUp
                    className="h-4 w-4 text-blue-600 dark:text-blue-400"
                    aria-hidden="true"
                  />
                </span>
              </div>
            </CardHeader>
            <CardContent>
              {loadingStats ? (
                <div className="h-8 w-32 animate-pulse rounded bg-muted" />
              ) : (
                <>
                  <p className="text-2xl font-bold tabular-nums text-foreground">
                    {formatINR(platformRevenue)}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Platform fees collected
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          {/* Total Payments */}
          <Card className="shadow-card">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Total Payments
                </CardTitle>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-50 dark:bg-amber-900/20">
                  <CreditCard
                    className="h-4 w-4 text-amber-600 dark:text-amber-400"
                    aria-hidden="true"
                  />
                </span>
              </div>
            </CardHeader>
            <CardContent>
              {loadingStats ? (
                <div className="h-8 w-32 animate-pulse rounded bg-muted" />
              ) : (
                <>
                  <p className="text-2xl font-bold tabular-nums text-foreground">
                    {totalPaymentsCount.toLocaleString('en-IN')}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Transactions recorded
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* ── Payments table ───────────────────────────────────── */}
        <Card className="shadow-card">
          <CardHeader>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Transaction History</CardTitle>
                {!loadingPayments && (
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {pagination.total.toLocaleString('en-IN')} transaction
                    {pagination.total !== 1 ? 's' : ''} found
                  </p>
                )}
              </div>

              {/* Status filter */}
              <Select value={statusFilter} onValueChange={handleFilterChange}>
                <SelectTrigger className="w-48" aria-label="Filter by status">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  {FILTER_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>

          <CardContent>
            {loadingPayments ? (
              <div className="flex justify-center py-16">
                <LoadingSpinner />
              </div>
            ) : payments.length === 0 ? (
              <EmptyState
                icon={CreditCard}
                title="No transactions found"
                description={
                  statusFilter === 'ALL'
                    ? 'No payment records exist yet.'
                    : `No ${statusFilter.toLowerCase()} payments at this time.`
                }
                action={
                  statusFilter !== 'ALL'
                    ? {
                        label: 'Clear filter',
                        onClick: () => handleFilterChange('ALL'),
                        variant: 'outline',
                      }
                    : undefined
                }
              />
            ) : (
              <>
                {/* ── Desktop table (hidden on mobile) ── */}
                <div className="hidden sm:block overflow-x-auto">
                  <table
                    className="w-full min-w-[900px] text-sm"
                    role="table"
                    aria-label="Payment transactions"
                  >
                    <thead>
                      <tr className="border-b border-border">
                        {[
                          'Transaction ID',
                          'Booking ID',
                          'Amount',
                          'Platform Fee',
                          'Chef Amount',
                          'Method',
                          'Status',
                          'Date',
                        ].map((heading) => (
                          <th
                            key={heading}
                            scope="col"
                            className="pb-3 pr-4 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground last:pr-0"
                          >
                            {heading}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {payments.map((payment) => (
                        <tr
                          key={payment.id}
                          className="group transition-colors hover:bg-muted/40"
                        >
                          {/* Transaction ID */}
                          <td className="py-3 pr-4">
                            <span
                              className="font-mono text-xs text-muted-foreground"
                              title={payment.transactionId ?? undefined}
                            >
                              {truncateId(payment.transactionId)}
                            </span>
                          </td>

                          {/* Booking ID */}
                          <td className="py-3 pr-4">
                            <span
                              className="font-mono text-xs text-muted-foreground"
                              title={payment.bookingId}
                            >
                              {truncateId(payment.bookingId)}
                            </span>
                          </td>

                          {/* Amount */}
                          <td className="py-3 pr-4">
                            <span className="font-semibold tabular-nums text-foreground">
                              {formatINR(payment.amount)}
                            </span>
                          </td>

                          {/* Platform Fee */}
                          <td className="py-3 pr-4">
                            <span className="tabular-nums text-muted-foreground">
                              {formatINR(payment.platformFee)}
                            </span>
                          </td>

                          {/* Chef Amount */}
                          <td className="py-3 pr-4">
                            <span className="tabular-nums text-muted-foreground">
                              {formatINR(payment.chefAmount)}
                            </span>
                          </td>

                          {/* Payment Method */}
                          <td className="py-3 pr-4">
                            <span className="capitalize text-muted-foreground">
                              {payment.paymentMethod
                                ? payment.paymentMethod
                                    .replace(/_/g, ' ')
                                    .toLowerCase()
                                : '—'}
                            </span>
                          </td>

                          {/* Status badge */}
                          <td className="py-3 pr-4">
                            <PaymentStatusBadge
                              status={payment.paymentStatus}
                            />
                          </td>

                          {/* Date */}
                          <td className="py-3 text-xs tabular-nums text-muted-foreground">
                            {formatDate(payment.createdAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* ── Mobile card list (hidden on sm+) ── */}
                <div className="sm:hidden space-y-3">
                  {payments.map((payment) => (
                    <div
                      key={payment.id}
                      className="rounded-lg border border-border bg-card p-4 space-y-3"
                    >
                      {/* Top row: amount + status */}
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-bold tabular-nums text-foreground">
                          {formatINR(payment.amount)}
                        </span>
                        <PaymentStatusBadge status={payment.paymentStatus} />
                      </div>

                      {/* Date */}
                      <p className="text-xs tabular-nums text-muted-foreground">
                        {formatDate(payment.createdAt)}
                      </p>

                      {/* Fee breakdown */}
                      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                        <span className="text-muted-foreground">Platform fee</span>
                        <span className="tabular-nums text-right text-muted-foreground">
                          {formatINR(payment.platformFee)}
                        </span>
                        <span className="text-muted-foreground">Chef amount</span>
                        <span className="tabular-nums text-right text-muted-foreground">
                          {formatINR(payment.chefAmount)}
                        </span>
                      </div>

                      {/* Method + IDs */}
                      <div className="space-y-1 text-xs text-muted-foreground">
                        {payment.paymentMethod && (
                          <p>
                            <span className="font-medium">Method: </span>
                            <span className="capitalize">
                              {payment.paymentMethod.replace(/_/g, ' ').toLowerCase()}
                            </span>
                          </p>
                        )}
                        <p className="font-mono truncate" title={payment.transactionId ?? undefined}>
                          <span className="font-sans font-medium not-italic">Txn: </span>
                          {truncateId(payment.transactionId)}
                        </p>
                        <p className="font-mono truncate" title={payment.bookingId}>
                          <span className="font-sans font-medium not-italic">Booking: </span>
                          {truncateId(payment.bookingId)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Pagination */}
                {pagination.totalPages > 1 && (
                  <div className="mt-6">
                    <Pagination
                      page={page}
                      totalPages={pagination.totalPages}
                      onPageChange={setPage}
                    />
                  </div>
                )}

                {/* Row count summary */}
                <p className="mt-3 text-center text-xs text-muted-foreground">
                  Showing{' '}
                  {Math.min(
                    (page - 1) * PAGE_LIMIT + 1,
                    pagination.total,
                  ).toLocaleString('en-IN')}
                  –
                  {Math.min(
                    page * PAGE_LIMIT,
                    pagination.total,
                  ).toLocaleString('en-IN')}{' '}
                  of {pagination.total.toLocaleString('en-IN')} transactions
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
