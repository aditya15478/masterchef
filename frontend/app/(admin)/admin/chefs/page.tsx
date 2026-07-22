'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import {
  ChefHat,
  CheckCircle2,
  XCircle,
  Star,
  Loader2,
  AlertCircle,
} from 'lucide-react'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { EmptyState } from '@/components/common/EmptyState'
import { Pagination } from '@/components/common/Pagination'
import { AvailabilityStatusBadge } from '@/components/common/StatusBadge'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { useAuthStore } from '@/store/auth.store'
import { useToast } from '@/hooks/useToast'
import { apiClient } from '@/lib/axios'
import { Role } from '@/types'
import type { ChefProfile, User } from '@/types'
import { cn } from '@/lib/utils'

// ── Types ─────────────────────────────────────────────────────

type Tab = 'all' | 'pending' | 'approved'

/** Shape returned by GET /api/v1/admin/pending-approvals */
interface PendingApproval {
  id: string
  userId: string
  user: {
    id: string
    name: string
    email: string
    phone?: string | null
    createdAt: string
  }
  experienceYears: number
  specialties: string[]
  documents: string[]
  healthCertificate: string | null
  bio?: string | null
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

function StarRating({ rating }: { rating: number }) {
  const full = Math.floor(rating)
  const half = rating - full >= 0.5

  return (
    <span
      className="inline-flex items-center gap-0.5"
      aria-label={`${rating.toFixed(1)} out of 5 stars`}
    >
      {Array.from({ length: 5 }).map((_, i) => {
        const filled = i < full
        const isHalf = !filled && i === full && half
        return (
          <Star
            key={i}
            className={cn(
              'h-3.5 w-3.5',
              filled || isHalf
                ? 'fill-amber-400 text-amber-400'
                : 'fill-none text-muted-foreground/30',
            )}
            aria-hidden="true"
          />
        )
      })}
    </span>
  )
}

// ── Chef Card (All / Approved tabs) ───────────────────────────

interface ChefGridCardProps {
  chef: ChefProfile
  isApproved?: boolean
}

function ChefGridCard({ chef, isApproved }: ChefGridCardProps) {
  const name = chef.user?.name ?? 'Chef'
  const email = chef.user?.email ?? ''

  return (
    <Card className="shadow-card">
      <CardContent className="p-5 flex flex-col gap-4">
        {/* Header: avatar + identity + approval badge */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar className="h-11 w-11 shrink-0">
              <AvatarImage
                src={(chef.user as (User & { profileImage?: string | null }) | undefined)?.profileImage ?? undefined}
                alt={name}
              />
              <AvatarFallback className="text-sm font-semibold">
                {initials(name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">{name}</p>
              <p className="text-xs text-muted-foreground truncate">{email}</p>
            </div>
          </div>
          {/* Approval status badge */}
          {isApproved !== undefined && (
            <Badge
              variant={isApproved ? 'success' : 'warning'}
              className="shrink-0 text-[10px]"
            >
              {isApproved ? 'Approved' : 'Pending'}
            </Badge>
          )}
        </div>

        {/* Rating row */}
        <div className="flex items-center gap-2">
          <StarRating rating={chef.rating} />
          <span className="text-xs font-medium tabular-nums text-foreground">
            {chef.rating.toFixed(1)}/5
          </span>
          <span className="text-xs text-muted-foreground">
            ({chef.reviewsCount.toLocaleString('en-IN')} reviews)
          </span>
        </div>

        {/* Experience + availability */}
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">
            <span className="font-medium text-foreground tabular-nums">
              {chef.experienceYears}
            </span>{' '}
            yr{chef.experienceYears !== 1 ? 's' : ''} experience
          </span>
          <AvailabilityStatusBadge status={chef.availabilityStatus} />
        </div>

        {/* Specialties */}
        {chef.specialties.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {chef.specialties.slice(0, 3).map((s) => (
              <Badge key={s} variant="outline" className="text-[11px] px-2 py-0">
                {s}
              </Badge>
            ))}
            {chef.specialties.length > 3 && (
              <span className="self-center text-xs text-muted-foreground">
                +{chef.specialties.length - 3}
              </span>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ── Pending Approval Card ─────────────────────────────────────

interface PendingCardProps {
  chef: PendingApproval
  actioningId: string | null
  onApprove: (id: string) => void
  onReject: (id: string) => void
}

function PendingChefCard({
  chef,
  actioningId,
  onApprove,
  onReject,
}: PendingCardProps) {
  const name = chef.user.name
  const isActioning = actioningId === chef.userId

  return (
    <Card className="shadow-card">
      <CardContent className="p-5 flex flex-col gap-4">
        {/* Header: avatar + identity + pending badge */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar className="h-11 w-11 shrink-0">
              <AvatarFallback className="text-sm font-semibold">
                {initials(name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">{name}</p>
              <p className="text-xs text-muted-foreground truncate">{chef.user.email}</p>
              {chef.user.phone && (
                <p className="text-xs text-muted-foreground truncate">{chef.user.phone}</p>
              )}
            </div>
          </div>
          <Badge variant="warning" className="shrink-0 text-[10px]">
            Pending
          </Badge>
        </div>

        {/* Bio */}
        {chef.bio && (
          <p className="text-xs text-muted-foreground line-clamp-2">{chef.bio}</p>
        )}

        {/* Experience */}
        <div className="text-xs text-muted-foreground">
          <span className="font-medium text-foreground tabular-nums">
            {chef.experienceYears}
          </span>{' '}
          yr{chef.experienceYears !== 1 ? 's' : ''} experience
        </div>

        {/* Specialties */}
        {chef.specialties.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {chef.specialties.slice(0, 3).map((s) => (
              <Badge key={s} variant="outline" className="text-[11px] px-2 py-0">
                {s}
              </Badge>
            ))}
            {chef.specialties.length > 3 && (
              <span className="self-center text-xs text-muted-foreground">
                +{chef.specialties.length - 3}
              </span>
            )}
          </div>
        )}

        {/* Documents indicator */}
        <div className="flex items-center gap-1.5 text-xs">
          {chef.documents.length > 0 ? (
            <>
              <CheckCircle2
                className="h-3.5 w-3.5 text-green-600 dark:text-green-400"
                aria-hidden="true"
              />
              <span className="text-green-700 dark:text-green-400">
                {chef.documents.length} document{chef.documents.length !== 1 ? 's' : ''} uploaded
              </span>
            </>
          ) : (
            <>
              <AlertCircle
                className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />
              <span className="text-amber-700 dark:text-amber-400">No documents</span>
            </>
          )}
          {chef.healthCertificate && (
            <Badge variant="outline" className="ml-auto text-[10px] px-1.5 py-0 text-green-700 border-green-300 dark:text-green-400 dark:border-green-800">
              Health cert
            </Badge>
          )}
        </div>

        {/* Joined date */}
        <p className="text-[11px] text-muted-foreground">
          Applied{' '}
          {new Date(chef.user.createdAt).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })}
        </p>

        {/* Actions */}
        <div className="flex gap-2 pt-1 border-t border-border">
          <Button
            size="sm"
            disabled={isActioning}
            onClick={() => onApprove(chef.userId)}
            className="flex-1 h-8 gap-1.5 text-xs"
          >
            {isActioning ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Approve
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={isActioning}
            onClick={() => onReject(chef.userId)}
            className={cn(
              'flex-1 h-8 gap-1.5 text-xs',
              'text-destructive border-destructive/40 hover:bg-destructive/5 hover:text-destructive',
            )}
          >
            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Reject
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

// ── Tab Button ────────────────────────────────────────────────

interface TabButtonProps {
  active: boolean
  onClick: () => void
  children: React.ReactNode
  count?: number
}

function TabButton({ active, onClick, children, count }: TabButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'relative flex items-center gap-2 px-4 py-2.5 text-sm font-medium',
        'transition-colors duration-150 whitespace-nowrap',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
        'rounded-none border-b-2',
        active
          ? 'border-primary text-foreground'
          : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border',
      )}
      aria-current={active ? 'page' : undefined}
    >
      {children}
      {count !== undefined && count > 0 && (
        <span
          className={cn(
            'inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full px-1.5',
            'text-[10px] font-semibold tabular-nums',
            active
              ? 'bg-primary text-primary-foreground'
              : 'bg-muted text-muted-foreground',
          )}
        >
          {count}
        </span>
      )}
    </button>
  )
}

// ── Page ──────────────────────────────────────────────────────

export default function AdminChefsPage() {
  const { user } = useAuthStore()
  const router = useRouter()
  const { toast } = useToast()

  // ── Tab state ──────────────────────────────────────────────
  const [activeTab, setActiveTab] = React.useState<Tab>('all')

  // ── All Chefs state ────────────────────────────────────────
  const [allChefs, setAllChefs] = React.useState<ChefProfile[]>([])
  const [allPage, setAllPage] = React.useState(1)
  const [allTotalPages, setAllTotalPages] = React.useState(1)
  const [allLoading, setAllLoading] = React.useState(false)

  // ── Approved state ─────────────────────────────────────────
  const [approvedChefs, setApprovedChefs] = React.useState<ChefProfile[]>([])
  const [approvedPage, setApprovedPage] = React.useState(1)
  const [approvedTotalPages, setApprovedTotalPages] = React.useState(1)
  const [approvedLoading, setApprovedLoading] = React.useState(false)

  // ── Pending state ──────────────────────────────────────────
  const [pendingChefs, setPendingChefs] = React.useState<PendingApproval[]>([])
  const [pendingLoading, setPendingLoading] = React.useState(false)
  const [actioningId, setActioningId] = React.useState<string | null>(null)

  // ── Admin guard ────────────────────────────────────────────
  React.useEffect(() => {
    if (user && user.role !== Role.ADMIN) {
      router.replace('/dashboard')
    }
  }, [user, router])

  // ── Fetch: all chefs ───────────────────────────────────────
  const fetchAllChefs = React.useCallback(
    async (page: number) => {
      setAllLoading(true)
      try {
        const res = await apiClient.get<{
          data: ChefProfile[]
          totalPages: number
        }>(`/api/v1/chefs?page=${page}&limit=12`)
        setAllChefs(res.data.data)
        setAllTotalPages(res.data.totalPages ?? 1)
      } catch {
        toast({ title: 'Failed to load chefs', variant: 'destructive' })
      } finally {
        setAllLoading(false)
      }
    },
    [toast],
  )

  // ── Fetch: approved chefs ──────────────────────────────────
  const fetchApprovedChefs = React.useCallback(
    async (page: number) => {
      setApprovedLoading(true)
      try {
        const res = await apiClient.get<{
          data: ChefProfile[]
          totalPages: number
        }>(`/api/v1/chefs?page=${page}&limit=12&approvalStatus=APPROVED`)
        setApprovedChefs(res.data.data)
        setApprovedTotalPages(res.data.totalPages ?? 1)
      } catch {
        toast({ title: 'Failed to load approved chefs', variant: 'destructive' })
      } finally {
        setApprovedLoading(false)
      }
    },
    [toast],
  )

  // ── Fetch: pending approvals ───────────────────────────────
  const fetchPending = React.useCallback(async () => {
    setPendingLoading(true)
    try {
      const res = await apiClient.get<{ data: PendingApproval[] }>(
        '/api/v1/admin/pending-approvals',
      )
      setPendingChefs(res.data.data)
    } catch {
      toast({ title: 'Failed to load pending approvals', variant: 'destructive' })
    } finally {
      setPendingLoading(false)
    }
  }, [toast])

  // ── Initial loads per tab ──────────────────────────────────
  React.useEffect(() => {
    if (user?.role !== Role.ADMIN) return
    if (activeTab === 'all') fetchAllChefs(allPage)
  }, [activeTab, allPage, user, fetchAllChefs])

  React.useEffect(() => {
    if (user?.role !== Role.ADMIN) return
    if (activeTab === 'approved') fetchApprovedChefs(approvedPage)
  }, [activeTab, approvedPage, user, fetchApprovedChefs])

  React.useEffect(() => {
    if (user?.role !== Role.ADMIN) return
    if (activeTab === 'pending') fetchPending()
  }, [activeTab, user, fetchPending])

  // ── Approve handler ────────────────────────────────────────
  const handleApprove = async (chefUserId: string) => {
    setActioningId(chefUserId)
    try {
      await apiClient.patch(`/api/v1/admin/chefs/${chefUserId}/approve`)
      setPendingChefs((prev) => prev.filter((c) => c.userId !== chefUserId))
      toast({
        title: 'Chef approved',
        description: 'The chef is now approved and can accept bookings.',
      })
    } catch {
      toast({ title: 'Failed to approve chef', variant: 'destructive' })
    } finally {
      setActioningId(null)
    }
  }

  // ── Reject handler ─────────────────────────────────────────
  const handleReject = async (chefUserId: string) => {
    const reason = window.prompt(
      'Enter a reason for rejection (optional):',
    )
    // User cancelled the prompt
    if (reason === null) return

    setActioningId(chefUserId)
    try {
      await apiClient.patch(`/api/v1/admin/chefs/${chefUserId}/reject`, {
        reason: reason.trim() || undefined,
      })
      setPendingChefs((prev) => prev.filter((c) => c.userId !== chefUserId))
      toast({
        title: 'Chef rejected',
        description: 'The application has been declined.',
      })
    } catch {
      toast({ title: 'Failed to reject chef', variant: 'destructive' })
    } finally {
      setActioningId(null)
    }
  }

  // ── Guard: not loaded yet ──────────────────────────────────
  if (!user || user.role !== Role.ADMIN) return null

  // ── Render ─────────────────────────────────────────────────
  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Page header */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <ChefHat className="h-6 w-6 text-primary" aria-hidden="true" />
            Chef Management
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            View all chefs, approve or reject pending applications, and manage the chef roster.
          </p>
        </div>

        {/* Tab bar */}
        <div className="border-b border-border">
          <nav
            className="-mb-px flex gap-1 overflow-x-auto"
            aria-label="Chef management tabs"
          >
            <TabButton
              active={activeTab === 'all'}
              onClick={() => setActiveTab('all')}
            >
              All Chefs
            </TabButton>
            <TabButton
              active={activeTab === 'pending'}
              onClick={() => setActiveTab('pending')}
              count={pendingChefs.length}
            >
              Pending Approval
            </TabButton>
            <TabButton
              active={activeTab === 'approved'}
              onClick={() => setActiveTab('approved')}
            >
              Approved
            </TabButton>
          </nav>
        </div>

        {/* ── All Chefs tab ────────────────────────────────── */}
        {activeTab === 'all' && (
          <section aria-label="All chefs">
            {allLoading ? (
              <div className="flex justify-center py-24">
                <LoadingSpinner size="lg" label="Loading chefs…" />
              </div>
            ) : allChefs.length === 0 ? (
              <EmptyState
                icon={ChefHat}
                title="No chefs found"
                description="There are no chefs registered on the platform yet."
                className="py-24"
              />
            ) : (
              <div className="space-y-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {allChefs.map((chef) => (
                    <ChefGridCard key={chef.id} chef={chef} />
                  ))}
                </div>
                <Pagination
                  page={allPage}
                  totalPages={allTotalPages}
                  onPageChange={setAllPage}
                />
              </div>
            )}
          </section>
        )}

        {/* ── Pending Approval tab ─────────────────────────── */}
        {activeTab === 'pending' && (
          <section aria-label="Pending chef approvals">
            {pendingLoading ? (
              <div className="flex justify-center py-24">
                <LoadingSpinner size="lg" label="Loading pending approvals…" />
              </div>
            ) : pendingChefs.length === 0 ? (
              <EmptyState
                icon={CheckCircle2}
                title="All caught up"
                description="There are no chef applications awaiting review right now."
                className="py-24"
              />
            ) : (
              <div className="space-y-4">
                {/* Count summary */}
                <p className="text-sm text-muted-foreground">
                  <span className="font-semibold tabular-nums text-foreground">
                    {pendingChefs.length}
                  </span>{' '}
                  application{pendingChefs.length !== 1 ? 's' : ''} awaiting review
                </p>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {pendingChefs.map((chef) => (
                    <PendingChefCard
                      key={chef.id}
                      chef={chef}
                      actioningId={actioningId}
                      onApprove={handleApprove}
                      onReject={handleReject}
                    />
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* ── Approved tab ─────────────────────────────────── */}
        {activeTab === 'approved' && (
          <section aria-label="Approved chefs">
            {approvedLoading ? (
              <div className="flex justify-center py-24">
                <LoadingSpinner size="lg" label="Loading approved chefs…" />
              </div>
            ) : approvedChefs.length === 0 ? (
              <EmptyState
                icon={ChefHat}
                title="No approved chefs"
                description="No chefs have been approved yet."
                className="py-24"
              />
            ) : (
              <div className="space-y-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {approvedChefs.map((chef) => (
                    <ChefGridCard key={chef.id} chef={chef} isApproved={true} />
                  ))}
                </div>
                <Pagination
                  page={approvedPage}
                  totalPages={approvedTotalPages}
                  onPageChange={setApprovedPage}
                />
              </div>
            )}
          </section>
        )}
      </div>
    </DashboardLayout>
  )
}
