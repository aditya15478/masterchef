'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import {
  Users,
  CalendarDays,
  IndianRupee,
  ChefHat,
  CheckCircle2,
  XCircle,
  Loader2,
  AlertCircle,
} from 'lucide-react'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { StatsCard } from '@/components/dashboard/StatsCard'
import { RecentBookings } from '@/components/dashboard/RecentBookings'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { useAuthStore } from '@/store/auth.store'
import { useToast } from '@/hooks/useToast'
import { apiClient } from '@/lib/axios'
import { Role } from '@/types'
import type { Booking, User } from '@/types'

// ── Types ─────────────────────────────────────────────────────

interface AdminStats {
  totalUsers: number
  totalChefs: number
  totalBookings: number
  totalRevenue: number
  newUsersThisMonth: number
  newBookingsThisMonth: number
  revenueThisMonth: number
  pendingChefApprovals: number
}

interface PendingChef extends User {
  chefProfile?: {
    id: string
    experienceYears: number
    specialties: string[]
    documents: string[]
    healthCertificate: string | null
  }
}

// ── Helpers ───────────────────────────────────────────────────

function initials(name: string) {
  return name.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase()
}

// ── AdminDashboardPage ────────────────────────────────────────

export default function AdminDashboardPage() {
  const { user } = useAuthStore()
  const router   = useRouter()
  const { toast }= useToast()

  const [stats, setStats]               = React.useState<AdminStats | null>(null)
  const [pendingChefs, setPendingChefs] = React.useState<PendingChef[]>([])
  const [recentBookings, setRecentBookings] = React.useState<Booking[]>([])
  const [loading, setLoading]           = React.useState(true)
  const [approvingId, setApprovingId]   = React.useState<string | null>(null)

  // Guard: admin only
  React.useEffect(() => {
    if (user && user.role !== Role.ADMIN) {
      router.replace('/dashboard')
    }
  }, [user, router])

  // Fetch all dashboard data in parallel
  React.useEffect(() => {
    if (user?.role !== Role.ADMIN) return

    Promise.all([
      apiClient.get<{ data: AdminStats }>('/api/v1/admin/stats'),
      apiClient.get<{ data: PendingChef[] }>('/api/v1/admin/pending-approvals'),
      apiClient.get<{ data: Booking[] }>('/api/v1/admin/bookings/recent'),
    ])
      .then(([statsRes, chefsRes, bookingsRes]) => {
        setStats(statsRes.data.data)
        setPendingChefs(chefsRes.data.data)
        setRecentBookings(bookingsRes.data.data)
      })
      .catch(() => toast({ title: 'Failed to load dashboard', variant: 'destructive' }))
      .finally(() => setLoading(false))
  }, [user, toast])

  const handleChefAction = async (chefUserId: string, action: 'approve' | 'reject') => {
    setApprovingId(chefUserId)
    try {
      await apiClient.patch(`/api/v1/admin/chefs/${chefUserId}/${action}`)
      setPendingChefs((prev) => prev.filter((c) => c.id !== chefUserId))
      toast({
        title: action === 'approve' ? 'Chef approved' : 'Chef rejected',
        description: action === 'approve'
          ? 'The chef can now accept bookings.'
          : 'The application has been declined.',
      })
    } catch {
      toast({ title: `Failed to ${action} chef`, variant: 'destructive' })
    } finally {
      setApprovingId(null)
    }
  }

  if (!user || user.role !== Role.ADMIN) return null

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center py-32">
          <LoadingSpinner />
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Admin Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Platform overview and pending actions.
          </p>
        </div>

        {/* Stats grid */}
        {stats && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <StatsCard
              title="Total Users"
              value={stats.totalUsers.toLocaleString('en-IN')}
              icon={Users}
              accent="blue"
              change={
                stats.totalUsers > 0
                  ? Math.round((stats.newUsersThisMonth / stats.totalUsers) * 100)
                  : undefined
              }
              changeLabel="new this month"
            />
            <StatsCard
              title="Total Chefs"
              value={stats.totalChefs.toLocaleString('en-IN')}
              icon={ChefHat}
              accent="orange"
            />
            <StatsCard
              title="Total Bookings"
              value={stats.totalBookings.toLocaleString('en-IN')}
              icon={CalendarDays}
              accent="amber"
              change={
                stats.totalBookings > 0
                  ? Math.round((stats.newBookingsThisMonth / stats.totalBookings) * 100)
                  : undefined
              }
              changeLabel="new this month"
            />
            <StatsCard
              title="Platform Revenue"
              value={`₹${stats.totalRevenue.toLocaleString('en-IN')}`}
              icon={IndianRupee}
              accent="green"
              change={
                stats.totalRevenue > 0
                  ? Math.round((stats.revenueThisMonth / stats.totalRevenue) * 100)
                  : undefined
              }
              changeLabel="this month"
            />
          </div>
        )}

        {/* Pending Chef Approvals */}
        <Card className="shadow-card">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CardTitle>Pending Chef Approvals</CardTitle>
                {pendingChefs.length > 0 && (
                  <Badge variant="destructive" className="ml-1">
                    {pendingChefs.length}
                  </Badge>
                )}
              </div>
            </div>
            <CardDescription>
              Review chef applications and verify their documents before approving.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {pendingChefs.length === 0 ? (
              <div className="flex items-center gap-3 rounded-lg bg-green-50 p-4 dark:bg-green-900/10">
                <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" aria-hidden="true" />
                <p className="text-sm text-green-700 dark:text-green-400">
                  All chef applications reviewed. No pending approvals.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto -mx-1 px-1">
                <table className="w-full min-w-[600px] text-sm" role="table">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="pb-2 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Chef
                      </th>
                      <th className="pb-2 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Experience
                      </th>
                      <th className="pb-2 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Specialties
                      </th>
                      <th className="pb-2 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Documents
                      </th>
                      <th className="pb-2 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {pendingChefs.map((chef) => (
                      <tr key={chef.id} className="group">
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-3">
                            <Avatar className="h-8 w-8">
                              <AvatarImage src={chef.profileImage ?? undefined} alt={chef.name} />
                              <AvatarFallback className="text-xs">{initials(chef.name)}</AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium text-foreground">{chef.name}</p>
                              <p className="text-xs text-muted-foreground">{chef.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 pr-4 text-muted-foreground">
                          {chef.chefProfile?.experienceYears ?? '—'} yrs
                        </td>
                        <td className="py-3 pr-4">
                          <div className="flex flex-wrap gap-1">
                            {(chef.chefProfile?.specialties ?? []).slice(0, 2).map((s) => (
                              <Badge key={s} variant="outline" className="text-[10px] px-1.5 py-0">
                                {s}
                              </Badge>
                            ))}
                            {(chef.chefProfile?.specialties.length ?? 0) > 2 && (
                              <span className="text-xs text-muted-foreground">
                                +{(chef.chefProfile?.specialties.length ?? 0) - 2}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 pr-4">
                          {(chef.chefProfile?.documents.length ?? 0) > 0 ? (
                            <span className="text-xs text-green-600 dark:text-green-400">
                              {chef.chefProfile?.documents.length} file(s)
                            </span>
                          ) : (
                            <div className="flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400">
                              <AlertCircle className="h-3 w-3" aria-hidden="true" />
                              No docs
                            </div>
                          )}
                        </td>
                        <td className="py-3">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              size="sm"
                              disabled={approvingId === chef.id}
                              onClick={() => handleChefAction(chef.id, 'approve')}
                              className="h-7 px-3 text-xs gap-1"
                            >
                              {approvingId === chef.id ? (
                                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                              ) : (
                                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                              )}
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={approvingId === chef.id}
                              onClick={() => handleChefAction(chef.id, 'reject')}
                              className="h-7 px-3 text-xs gap-1 text-destructive hover:text-destructive border-destructive/30 hover:bg-destructive/5"
                            >
                              <XCircle className="h-3 w-3" aria-hidden="true" />
                              Reject
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Bottom row: recent bookings + revenue */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <RecentBookings bookings={recentBookings} className="lg:col-span-2" />

          {/* Revenue summary */}
          {stats && (
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle>Revenue Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  {[
                    { label: 'Lifetime revenue',    value: stats.totalRevenue },
                    { label: 'This month',          value: stats.revenueThisMonth },
                    { label: 'Avg per booking',     value: stats.totalBookings > 0 ? Math.round(stats.totalRevenue / stats.totalBookings) : 0 },
                  ].map(({ label, value }) => (
                    <div key={label} className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">{label}</span>
                      <span className="font-semibold tabular-nums text-foreground">
                        ₹{value.toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Revenue bar */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Monthly vs lifetime</span>
                    <span className="tabular-nums">
                      {stats.totalRevenue > 0
                        ? ((stats.revenueThisMonth / stats.totalRevenue) * 100).toFixed(1)
                        : 0}%
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-valuenow={stats.revenueThisMonth}
                    aria-valuemax={stats.totalRevenue}
                    aria-label="Monthly revenue as percentage of lifetime"
                    className="h-2 w-full overflow-hidden rounded-full bg-brand-muted"
                  >
                    <div
                      className="h-full rounded-full bg-primary transition-all duration-500"
                      style={{
                        width: stats.totalRevenue > 0
                          ? `${Math.min(100, (stats.revenueThisMonth / stats.totalRevenue) * 100)}%`
                          : '0%',
                      }}
                    />
                  </div>
                </div>

                {/* Pending approvals warning */}
                {stats.pendingChefApprovals > 0 && (
                  <div className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 dark:bg-amber-900/10">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                    <p className="text-xs text-amber-700 dark:text-amber-400">
                      {stats.pendingChefApprovals} chef application
                      {stats.pendingChefApprovals !== 1 ? 's' : ''} awaiting review.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}
