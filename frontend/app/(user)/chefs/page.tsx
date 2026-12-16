'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import {
  Search,
  Star,
  ChefHat,
  Utensils,
  Users,
} from 'lucide-react'

import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { EmptyState } from '@/components/common/EmptyState'
import { Pagination } from '@/components/common/Pagination'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'

import { useAuthStore } from '@/store/auth.store'
import { useToast } from '@/hooks/useToast'
import { apiClient } from '@/lib/axios'
import { AvailabilityStatus } from '@/types'
import type { ChefProfile, User, PaginatedResponse } from '@/types'
import { cn } from '@/lib/utils'

// ── Constants ─────────────────────────────────────────────────

const LIMIT = 12
const DEBOUNCE_MS = 400

// ── Types ─────────────────────────────────────────────────────

type AvailabilityFilter = AvailabilityStatus | 'ALL'

interface FilterButton {
  label: string
  value: AvailabilityFilter
}

const FILTER_BUTTONS: FilterButton[] = [
  { label: 'All',       value: 'ALL' },
  { label: 'Available', value: AvailabilityStatus.AVAILABLE },
  { label: 'Busy',      value: AvailabilityStatus.BUSY },
]

// ── Helpers ───────────────────────────────────────────────────

function getInitials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0] ?? '')
    .join('')
    .toUpperCase()
}

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = React.useState(value)
  React.useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), delay)
    return () => window.clearTimeout(id)
  }, [value, delay])
  return debounced
}

// ── Availability indicator ────────────────────────────────────

interface AvailabilityDotProps {
  status: AvailabilityStatus
}

const STATUS_STYLES: Record<AvailabilityStatus, { dot: string; label: string }> = {
  [AvailabilityStatus.AVAILABLE]: { dot: 'bg-emerald-500', label: 'Available' },
  [AvailabilityStatus.BUSY]:      { dot: 'bg-amber-400',  label: 'Busy' },
  [AvailabilityStatus.OFFLINE]:   { dot: 'bg-slate-400',  label: 'Offline' },
}

function AvailabilityDot({ status }: AvailabilityDotProps) {
  const { dot, label } = STATUS_STYLES[status]
  return (
    <span
      className="inline-flex items-center gap-1.5"
      aria-label={`Status: ${label}`}
      title={label}
    >
      <span
        className={cn('h-2 w-2 shrink-0 rounded-full', dot)}
        aria-hidden="true"
      />
      <span className="text-xs text-muted-foreground">{label}</span>
    </span>
  )
}

// ── Chef card ─────────────────────────────────────────────────

interface ChefGridCardProps {
  chef: ChefProfile
  onPostRequest: (chefUserId: string) => void
}

function ChefGridCard({ chef, onPostRequest }: ChefGridCardProps) {
  const name  = chef.user?.name  ?? 'Chef'
  const email = chef.user?.email ?? ''

  const visibleSpecialties = chef.specialties.slice(0, 3)
  const extraCount         = chef.specialties.length - visibleSpecialties.length

  return (
    <Card className="group flex flex-col overflow-hidden rounded-2xl border-border/70 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-lg focus-within:shadow-card-lg">
      <div className="h-16 bg-gradient-to-br from-primary-100 via-primary-50 to-white" aria-hidden="true" />
      <CardContent className="-mt-9 flex flex-1 flex-col gap-4 p-5 pt-0">

        <div className="flex items-end justify-between gap-3">
          <Avatar className="h-[72px] w-[72px] shrink-0 border-4 border-white shadow-card">
            <AvatarImage
              src={chef.user?.profileImage ?? undefined}
              alt={name}
            />
            <AvatarFallback className="bg-primary-100 text-lg font-semibold text-primary-800">
              {getInitials(name)}
            </AvatarFallback>
          </Avatar>
          <span className="mb-1 rounded-full bg-card px-2.5 py-1 shadow-sm ring-1 ring-border">
            <AvailabilityDot status={chef.availabilityStatus} />
          </span>
        </div>

        <div className="min-w-0">
          <p className="truncate font-display text-base font-semibold text-foreground">
            {name}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {email}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-sm font-semibold tabular-nums text-amber-700">
            <Star
              className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-400"
              aria-hidden="true"
            />
            {chef.rating.toFixed(1)}
          </span>
          <span className="text-xs text-muted-foreground">
            ({chef.reviewsCount.toLocaleString('en-IN')}{' '}
            {chef.reviewsCount === 1 ? 'review' : 'reviews'})
          </span>
          <Badge variant="secondary" className="ml-auto gap-1.5 rounded-full text-xs">
            <ChefHat className="h-3 w-3 shrink-0" aria-hidden="true" />
            {chef.experienceYears} yr{chef.experienceYears !== 1 ? 's' : ''}
          </Badge>
        </div>

        {chef.specialties.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {visibleSpecialties.map((specialty) => (
              <Badge
                key={specialty}
                variant="outline"
                className="rounded-full border-primary-200 bg-primary-50 text-xs font-normal text-primary-800"
              >
                {specialty}
              </Badge>
            ))}
            {extraCount > 0 && (
              <span className="self-center text-xs text-muted-foreground">
                +{extraCount} more
              </span>
            )}
          </div>
        )}

        <div className="flex-1" />

        <Button
          className="w-full gap-2"
          onClick={() => onPostRequest(chef.userId)}
          aria-label={`Book ${name}`}
        >
          <Utensils className="h-4 w-4" aria-hidden="true" />
          Book Chef
        </Button>
      </CardContent>
    </Card>
  )
}

// ── Page ──────────────────────────────────────────────────────

export default function ChefsPage() {
  const router = useRouter()
  const { user, isAuthenticated, isHydrated, hydrateFromStorage } = useAuthStore()
  const { toast } = useToast()

  React.useEffect(() => { hydrateFromStorage() }, [hydrateFromStorage])

  React.useEffect(() => {
    if (isHydrated && !isAuthenticated) router.replace('/login')
  }, [isHydrated, isAuthenticated, router])

  // ── State ─────────────────────────────────────────────────

  const [chefs, setChefs]             = React.useState<ChefProfile[]>([])
  const [loading, setLoading]         = React.useState(true)
  const [page, setPage]               = React.useState(1)
  const [totalPages, setTotalPages]   = React.useState(1)
  const [totalCount, setTotalCount]   = React.useState(0)

  const [searchInput, setSearchInput]         = React.useState('')
  const [availability, setAvailability]       = React.useState<AvailabilityFilter>('ALL')

  const debouncedSearch = useDebounce(searchInput.trim(), DEBOUNCE_MS)

  // ── Fetch ─────────────────────────────────────────────────

  const fetchChefs = React.useCallback(async (
    query: string,
    avail: AvailabilityFilter,
    pg: number,
  ) => {
    setLoading(true)
    try {
      let response: PaginatedResponse<ChefProfile>

      if (query.length > 0) {
        // Search endpoint
        const params = new URLSearchParams({
          search: query,
          page:  String(pg),
          limit: String(LIMIT),
        })
        const { data } = await apiClient.get<PaginatedResponse<ChefProfile>>(
          `/api/v1/chefs/search?${params.toString()}`,
        )
        response = data
      } else {
        // Browse endpoint
        const params = new URLSearchParams({
          page:  String(pg),
          limit: String(LIMIT),
        })
        if (avail !== 'ALL') {
          params.set('availability', avail)
        }
        const { data } = await apiClient.get<PaginatedResponse<ChefProfile>>(
          `/api/v1/chefs?${params.toString()}`,
        )
        response = data
      }

      setChefs(response.data)
      setTotalPages(response.totalPages)
      setTotalCount(response.total)
    } catch {
      toast({ title: 'Failed to load chefs', variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }, [toast])

  // Reset to page 1 when filters / search change
  React.useEffect(() => {
    setPage(1)
  }, [debouncedSearch, availability])

  React.useEffect(() => {
    fetchChefs(debouncedSearch, availability, page)
  }, [debouncedSearch, availability, page, fetchChefs])

  // ── Handlers ──────────────────────────────────────────────

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchInput(e.target.value)
  }

  const handleAvailabilityChange = (value: AvailabilityFilter) => {
    setAvailability(value)
  }

  const handlePostRequest = (chefUserId: string) => {
    router.push(`/book-chef?chefId=${chefUserId}`)
  }

  const handlePageChange = (newPage: number) => {
    setPage(newPage)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // ── Render ────────────────────────────────────────────────

  const isSearchActive = debouncedSearch.length > 0

  if (!isHydrated || !user) return null

  return (
    <DashboardLayout>
      <div className="space-y-6">

        {/* Page header */}
        <div>
          <p className="eyebrow">Marketplace</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Browse <span className="gradient-text">Chefs</span>
          </h1>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground sm:text-base">
            Discover talented chefs available to cook for you.
          </p>
        </div>

        {/* Search + filters */}
        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-muted p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">

          <div className="relative w-full sm:max-w-sm">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              placeholder="Search by name or specialty…"
              value={searchInput}
              onChange={handleSearchChange}
              className="bg-card pl-10"
              aria-label="Search chefs"
            />
          </div>

          {!isSearchActive && (
            <div
              role="group"
              aria-label="Filter by availability"
              className="flex flex-wrap items-center gap-2"
            >
              {FILTER_BUTTONS.map((btn) => (
                <button
                  key={btn.value}
                  onClick={() => handleAvailabilityChange(btn.value)}
                  aria-pressed={availability === btn.value}
                  className={cn(
                    'rounded-full px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    availability === btn.value
                      ? 'bg-primary text-primary-foreground shadow-card'
                      : 'bg-card text-muted-foreground ring-1 ring-border hover:bg-primary-50 hover:text-primary-800',
                  )}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Result summary */}
        {!loading && (
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {isSearchActive
              ? `${totalCount} result${totalCount !== 1 ? 's' : ''} for "${debouncedSearch}"`
              : `${totalCount} chef${totalCount !== 1 ? 's' : ''} found`}
          </p>
        )}

        {/* Content */}
        {loading ? (
          <div className="flex justify-center py-20">
            <LoadingSpinner size="lg" label="Loading chefs…" />
          </div>
        ) : chefs.length === 0 ? (
          <EmptyState
            icon={Users}
            title={
              isSearchActive
                ? 'No chefs match your search'
                : 'No chefs available'
            }
            description={
              isSearchActive
                ? 'Try a different name, cuisine, or specialty.'
                : 'Check back soon — more chefs are joining the platform.'
            }
            action={
              isSearchActive
                ? {
                    label: 'Clear search',
                    onClick: () => setSearchInput(''),
                    variant: 'outline',
                  }
                : undefined
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {chefs.map((chef) => (
                <ChefGridCard
                  key={chef.id}
                  chef={chef}
                  onPostRequest={handlePostRequest}
                />

              ))}
            </div>

            <Pagination
              page={page}
              totalPages={totalPages}
              onPageChange={handlePageChange}
              className="mt-6"
            />
          </>
        )}

      </div>
    </DashboardLayout>
  )
}
