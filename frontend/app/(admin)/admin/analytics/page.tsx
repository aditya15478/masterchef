'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import {
  BarChart3,
  TrendingUp,
  IndianRupee,
  Users,
  ChefHat,
} from 'lucide-react'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/store/auth.store'
import { useToast } from '@/hooks/useToast'
import { apiClient } from '@/lib/axios'

// ── Types ─────────────────────────────────────────────────────

interface AdminStats {
  totalUsers: number
  totalChefs: number
  totalBookings: number
  totalRevenue: number
  platformRevenue: number
  pendingChefApprovals: number
}

interface RevenueEntry {
  period: string          // "YYYY-MM"
  totalAmount: number
  platformFee: number
  transactionCount: number
}

type Period = 3 | 6 | 12

// ── Helpers ───────────────────────────────────────────────────

function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`
}

function formatPeriodLabel(period: string): string {
  // period is "YYYY-MM"
  const [year, month] = period.split('-')
  const date = new Date(Number(year), Number(month) - 1, 1)
  return date.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
}

// ── AdminAnalyticsPage ────────────────────────────────────────

export default function AdminAnalyticsPage() {
  const { user }   = useAuthStore()
  const router     = useRouter()
  const { toast }  = useToast()

  const [stats, setStats]         = React.useState<AdminStats | null>(null)
  const [revenue, setRevenue]     = React.useState<RevenueEntry[]>([])
  const [period, setPeriod]       = React.useState<Period>(12)
  const [loading, setLoading]     = React.useState(true)
  const [revenueLoading, setRevenueLoading] = React.useState(false)

  // ── Admin guard ─────────────────────────────────────────────
  React.useEffect(() => {
    if (user && user.role !== 'ADMIN') {
      router.replace('/dashboard')
    }
  }, [user, router])

  // ── Initial parallel fetch ───────────────────────────────────
  React.useEffect(() => {
    if (user?.role !== 'ADMIN') return

    setLoading(true)
    Promise.all([
      apiClient.get<{ data: AdminStats }>('/api/v1/admin/stats'),
      apiClient.get<{ data: RevenueEntry[] }>(`/api/v1/admin/revenue?period=${period}`),
    ])
      .then(([statsRes, revenueRes]) => {
        setStats(statsRes.data.data)
        setRevenue(revenueRes.data.data)
      })
      .catch(() =>
        toast({ title: 'Failed to load analytics data', variant: 'destructive' }),
      )
      .finally(() => setLoading(false))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user])

  // ── Refetch revenue on period change (skip initial mount) ────
  const isFirstRender = React.useRef(true)
  React.useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
    if (user?.role !== 'ADMIN') return

    setRevenueLoading(true)
    apiClient
      .get<{ data: RevenueEntry[] }>(`/api/v1/admin/revenue?period=${period}`)
      .then((res) => setRevenue(res.data.data))
      .catch(() =>
        toast({ title: 'Failed to load revenue data', variant: 'destructive' }),
      )
      .finally(() => setRevenueLoading(false))
  }, [period, user, toast])

  // ── Computed values ──────────────────────────────────────────
  const totalRevenue     = revenue.reduce((sum, r) => sum + r.totalAmount, 0)
  const totalPlatformFee = revenue.reduce((sum, r) => sum + r.platformFee, 0)
  const totalChefPayout  = totalRevenue - totalPlatformFee
  const totalTxns        = revenue.reduce((sum, r) => sum + r.transactionCount, 0)
  const maxMonthlyRevenue = Math.max(...revenue.map((r) => r.totalAmount), 1)

  // ── Guards ───────────────────────────────────────────────────
  if (!user || user.role !== 'ADMIN') return null

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center py-32">
          <LoadingSpinner size="lg" label="Loading analytics…" />
        </div>
      </DashboardLayout>
    )
  }

  // ── Render ───────────────────────────────────────────────────
  return (
    <DashboardLayout>
      <div className="space-y-8">

        {/* ── Page header ─────────────────────────────────────── */}
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Analytics &amp; Revenue
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Platform-wide revenue breakdown and key metrics.
            </p>
          </div>

          {/* Period selector */}
          <div className="flex items-center gap-2">
            {([3, 6, 12] as Period[]).map((p) => (
              <Button
                key={p}
                size="sm"
                variant={period === p ? 'default' : 'outline'}
                onClick={() => setPeriod(p)}
                className="h-8 px-3 text-xs"
              >
                {p} months
              </Button>
            ))}
          </div>
        </div>

        {/* ── Summary cards ───────────────────────────────────── */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {/* Total Revenue */}
          <Card className="shadow-card">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Total Revenue
                </CardTitle>
                <IndianRupee
                  className="h-4 w-4 text-green-500"
                  aria-hidden="true"
                />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold tabular-nums text-foreground">
                {formatINR(totalRevenue)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {period}-month period
              </p>
            </CardContent>
          </Card>

          {/* Platform Fees */}
          <Card className="shadow-card">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Platform Fees
                </CardTitle>
                <TrendingUp
                  className="h-4 w-4 text-blue-500"
                  aria-hidden="true"
                />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold tabular-nums text-foreground">
                {formatINR(totalPlatformFee)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {totalRevenue > 0
                  ? `${((totalPlatformFee / totalRevenue) * 100).toFixed(1)}% of revenue`
                  : 'No revenue yet'}
              </p>
            </CardContent>
          </Card>

          {/* Chef Payouts */}
          <Card className="shadow-card">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Chef Payouts
                </CardTitle>
                <ChefHat
                  className="h-4 w-4 text-orange-500"
                  aria-hidden="true"
                />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold tabular-nums text-foreground">
                {formatINR(totalChefPayout)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {totalRevenue > 0
                  ? `${((totalChefPayout / totalRevenue) * 100).toFixed(1)}% of revenue`
                  : 'No revenue yet'}
              </p>
            </CardContent>
          </Card>

          {/* Total Bookings */}
          <Card className="shadow-card">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Total Bookings
                </CardTitle>
                <BarChart3
                  className="h-4 w-4 text-purple-500"
                  aria-hidden="true"
                />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold tabular-nums text-foreground">
                {totalTxns.toLocaleString('en-IN')}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Across {period} months
              </p>
            </CardContent>
          </Card>
        </div>

        {/* ── Visual bar chart ─────────────────────────────────── */}
        <Card className="shadow-card">
          <CardHeader>
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary" aria-hidden="true" />
              <CardTitle>Monthly Revenue Chart</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            {revenueLoading ? (
              <div className="flex justify-center py-10">
                <LoadingSpinner label="Loading revenue data…" />
              </div>
            ) : revenue.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No revenue data available for this period.
              </p>
            ) : (
              <div className="space-y-3" role="list" aria-label="Monthly revenue bars">
                {revenue.map((entry) => {
                  const widthPct =
                    maxMonthlyRevenue > 0
                      ? (entry.totalAmount / maxMonthlyRevenue) * 100
                      : 0

                  return (
                    <div
                      key={entry.period}
                      role="listitem"
                      className="flex items-center gap-3"
                    >
                      {/* Month label */}
                      <span className="w-14 sm:w-20 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
                        {formatPeriodLabel(entry.period)}
                      </span>

                      {/* Bar track */}
                      <div className="relative flex-1 h-6 rounded-md bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-md bg-blue-500 transition-all duration-500"
                          style={{ width: `${widthPct}%` }}
                          role="progressbar"
                          aria-valuenow={entry.totalAmount}
                          aria-valuemax={maxMonthlyRevenue}
                          aria-label={`${formatPeriodLabel(entry.period)}: ${formatINR(entry.totalAmount)}`}
                        />
                      </div>

                      {/* Amount label */}
                      <span className="w-20 sm:w-28 shrink-0 text-right text-xs font-medium tabular-nums text-foreground">
                        {formatINR(entry.totalAmount)}
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* ── Monthly revenue table ────────────────────────────── */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Monthly Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {revenueLoading ? (
              <div className="flex justify-center py-10">
                <LoadingSpinner label="Loading revenue data…" />
              </div>
            ) : revenue.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No revenue data available for this period.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-sm" role="table">
                  <thead>
                    <tr className="border-b border-border bg-muted/40">
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Month
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Revenue
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Platform Fee
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Chef Payout
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Transactions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {revenue.map((entry) => {
                      const chefPayout = entry.totalAmount - entry.platformFee
                      return (
                        <tr
                          key={entry.period}
                          className="transition-colors hover:bg-muted/30"
                        >
                          <td className="px-6 py-3 font-medium text-foreground tabular-nums">
                            {formatPeriodLabel(entry.period)}
                          </td>
                          <td className="px-6 py-3 text-right tabular-nums text-foreground">
                            {formatINR(entry.totalAmount)}
                          </td>
                          <td className="px-6 py-3 text-right tabular-nums text-blue-600 dark:text-blue-400">
                            {formatINR(entry.platformFee)}
                          </td>
                          <td className="px-6 py-3 text-right tabular-nums text-orange-600 dark:text-orange-400">
                            {formatINR(chefPayout)}
                          </td>
                          <td className="px-6 py-3 text-right tabular-nums text-muted-foreground">
                            {entry.transactionCount.toLocaleString('en-IN')}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                  {/* Totals row */}
                  <tfoot>
                    <tr className="border-t-2 border-border bg-muted/40 font-semibold">
                      <td className="px-6 py-3 text-foreground">Total</td>
                      <td className="px-6 py-3 text-right tabular-nums text-foreground">
                        {formatINR(totalRevenue)}
                      </td>
                      <td className="px-6 py-3 text-right tabular-nums text-blue-600 dark:text-blue-400">
                        {formatINR(totalPlatformFee)}
                      </td>
                      <td className="px-6 py-3 text-right tabular-nums text-orange-600 dark:text-orange-400">
                        {formatINR(totalChefPayout)}
                      </td>
                      <td className="px-6 py-3 text-right tabular-nums text-muted-foreground">
                        {totalTxns.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* ── Additional platform stats ────────────────────────── */}
        {stats && (
          <Card className="shadow-card">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" aria-hidden="true" />
                <CardTitle>Platform Overview</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">

                {/* Total Users */}
                <div className="flex flex-col gap-1 rounded-lg border border-brand-border bg-background p-4">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Users className="h-4 w-4" aria-hidden="true" />
                    <span className="text-xs font-medium uppercase tracking-wide">
                      Total Users
                    </span>
                  </div>
                  <p className="text-2xl font-bold tabular-nums text-foreground">
                    {stats.totalUsers.toLocaleString('en-IN')}
                  </p>
                </div>

                {/* Verified Chefs */}
                <div className="flex flex-col gap-1 rounded-lg border border-brand-border bg-background p-4">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <ChefHat className="h-4 w-4" aria-hidden="true" />
                    <span className="text-xs font-medium uppercase tracking-wide">
                      Verified Chefs
                    </span>
                  </div>
                  <p className="text-2xl font-bold tabular-nums text-foreground">
                    {stats.totalChefs.toLocaleString('en-IN')}
                  </p>
                </div>

                {/* Pending Approvals */}
                <div className="flex flex-col gap-1 rounded-lg border border-brand-border bg-background p-4">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <BarChart3 className="h-4 w-4" aria-hidden="true" />
                    <span className="text-xs font-medium uppercase tracking-wide">
                      Pending Approvals
                    </span>
                  </div>
                  <p
                    className={`text-2xl font-bold tabular-nums ${
                      stats.pendingChefApprovals > 0
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-foreground'
                    }`}
                  >
                    {stats.pendingChefApprovals.toLocaleString('en-IN')}
                  </p>
                  {stats.pendingChefApprovals > 0 && (
                    <p className="text-xs text-amber-600 dark:text-amber-400">
                      Requires attention
                    </p>
                  )}
                </div>
              </div>

              {/* Lifetime revenue split bar */}
              {stats.totalRevenue > 0 && (
                <div className="mt-6 space-y-2">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <span className="inline-block h-2.5 w-2.5 rounded-sm bg-blue-500" />
                      Platform fees
                    </span>
                    <span className="flex items-center gap-1">
                      Chef payouts
                      <span className="inline-block h-2.5 w-2.5 rounded-sm bg-orange-400" />
                    </span>
                  </div>
                  <div
                    className="flex h-3 w-full overflow-hidden rounded-full bg-muted"
                    role="img"
                    aria-label="Lifetime revenue split between platform fees and chef payouts"
                  >
                    <div
                      className="h-full bg-blue-500 transition-all duration-500"
                      style={{
                        width: `${(stats.platformRevenue / stats.totalRevenue) * 100}%`,
                      }}
                    />
                    <div
                      className="h-full bg-orange-400 transition-all duration-500"
                      style={{
                        width: `${((stats.totalRevenue - stats.platformRevenue) / stats.totalRevenue) * 100}%`,
                      }}
                    />
                  </div>
                  <div className="flex justify-between text-xs tabular-nums text-muted-foreground">
                    <span>{formatINR(stats.platformRevenue)}</span>
                    <span>{formatINR(stats.totalRevenue - stats.platformRevenue)}</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

      </div>
    </DashboardLayout>
  )
}
