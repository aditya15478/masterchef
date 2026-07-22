'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  CalendarClock,
  ChefHat,
  CircleDollarSign,
  ClipboardList,
  Star,
  TrendingUp,
  Users,
  ArrowRight,
  BookOpen,
  Activity,
  CheckCircle2,
  Clock,
  XCircle,
  Shield,
  Zap,
  BarChart3,
  Sparkles,
} from 'lucide-react'

import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { RequestCard } from '@/components/requests/RequestCard'
import { useAuthStore } from '@/store/auth.store'
import { useToast } from '@/components/ui/use-toast'
import { useSocket } from '@/hooks/useSocket'
import { apiClient } from '@/lib/axios'
import { getMyBookings, createOffer, acceptBooking, rejectBooking } from '@/services/booking.service'
import { getChefs } from '@/services/chef.service'
import { getStats, getActivityFeed } from '@/services/admin.service'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import type { Booking, BookingRequest } from '@/types'
import type { PlatformStats, ActivityItem } from '@/services/admin.service'
import { cn, getErrorMessage } from '@/lib/utils'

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

function getTimeGreeting(): { text: string; emoji: string } {
  const h = new Date().getHours()
  if (h < 12) return { text: 'Good morning', emoji: '🌅' }
  if (h < 17) return { text: 'Good afternoon', emoji: '☀️' }
  if (h < 21) return { text: 'Good evening', emoji: '🌆' }
  return { text: 'Good night', emoji: '🌙' }
}

// ── Stat card ─────────────────────────────────────────────────────────────────

interface StatCardProps {
  label: string
  value: string | number
  subtext?: string
  icon: React.ElementType
  trend?: 'up' | 'neutral'
  accentClass?: string
}

function StatCard({ label, value, subtext, icon: Icon, trend, accentClass = 'bg-primary/10' }: StatCardProps) {
  return (
    <Card className="overflow-hidden transition-all hover:shadow-md hover:-translate-y-0.5">
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1 min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {label}
            </p>
            <p className="text-2xl font-bold tabular-nums text-foreground truncate">
              {value}
            </p>
            {subtext && (
              <p className={cn('text-xs', trend === 'up' ? 'text-emerald-600' : 'text-muted-foreground')}>
                {subtext}
              </p>
            )}
          </div>
          <div className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl', accentClass)}>
            <Icon className="h-5 w-5 text-primary" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ── Booking status chip ───────────────────────────────────────────────────────

const statusConfig: Record<string, { label: string; className: string; icon: React.ElementType }> = {
  PENDING:     { label: 'Pending',     className: 'bg-amber-100 text-amber-700',     icon: Clock },
  ACCEPTED:    { label: 'Accepted',    className: 'bg-blue-100 text-blue-700',       icon: CheckCircle2 },
  IN_PROGRESS: { label: 'In progress', className: 'bg-indigo-100 text-indigo-700',   icon: Activity },
  COMPLETED:   { label: 'Completed',   className: 'bg-emerald-100 text-emerald-700', icon: CheckCircle2 },
  CANCELLED:   { label: 'Cancelled',   className: 'bg-red-100 text-red-700',         icon: XCircle },
  REJECTED:    { label: 'Rejected',    className: 'bg-red-100 text-red-700',         icon: XCircle },
}

function BookingStatusChip({ status }: { status: string }) {
  const cfg = statusConfig[status] ?? { label: status, className: 'bg-brand-muted text-foreground', icon: Activity }
  const Icon = cfg.icon
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium', cfg.className)}>
      <Icon className="h-3 w-3" />
      {cfg.label}
    </span>
  )
}

// ── Section wrapper ───────────────────────────────────────────────────────────

function SectionCard({ title, action, children, className }: {
  title: string
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <Card className={className}>
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
        <CardTitle className="text-sm font-semibold">{title}</CardTitle>
        {action}
      </CardHeader>
      <CardContent className="pt-0">{children}</CardContent>
    </Card>
  )
}

function EmptyList({ message }: { message: string }) {
  return <p className="py-8 text-center text-sm text-muted-foreground">{message}</p>
}

// ══════════════════════════════════════════════════════════════════════════════
// USER DASHBOARD
// ══════════════════════════════════════════════════════════════════════════════

// ── Static data ───────────────────────────────────────────────────────────────

const CUISINES = [
  { id: 'Indian',         emoji: '🍛',  label: 'Indian',         sub: 'Curry, Biryani',
    image: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=400&h=220&fit=crop&auto=format&q=75' },
  { id: 'Chinese',        emoji: '🥢',  label: 'Chinese',        sub: 'Noodles, Momos',
    image: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=400&h=220&fit=crop&auto=format&q=75' },
  { id: 'Italian',        emoji: '🍕',  label: 'Italian',        sub: 'Pizza, Pasta',
    image: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400&h=220&fit=crop&auto=format&q=75' },
  { id: 'Continental',    emoji: '🥩',  label: 'Continental',    sub: 'Grills, Steaks',
    image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&h=220&fit=crop&auto=format&q=75' },
  { id: 'Thai',           emoji: '🌶️', label: 'Thai',           sub: 'Pad Thai, Curries',
    image: 'https://images.unsplash.com/photo-1562565652-a0d8f0c59eb4?w=400&h=220&fit=crop&auto=format&q=75' },
  { id: 'Mexican',        emoji: '🌮',  label: 'Mexican',        sub: 'Tacos, Burritos',
    image: 'https://images.unsplash.com/photo-1565299507177-b0ac66763828?w=400&h=220&fit=crop&auto=format&q=75' },
  { id: 'Japanese',       emoji: '🍣',  label: 'Japanese',       sub: 'Sushi, Ramen',
    image: 'https://images.unsplash.com/photo-1553621042-f6e147245754?w=400&h=220&fit=crop&auto=format&q=75' },
  { id: 'Middle Eastern', emoji: '🧆',  label: 'Middle Eastern', sub: 'Shawarma, Kebabs',
    image: 'https://images.unsplash.com/photo-1541014755-a83aed3e6c26?w=400&h=220&fit=crop&auto=format&q=75' },
]

// ── Cuisine card ──────────────────────────────────────────────────────────────

function CuisineCard({ cuisine }: { cuisine: typeof CUISINES[0] }) {
  return (
    <Link
      href={`/book-chef?cuisine=${encodeURIComponent(cuisine.id)}`}
      className="group overflow-hidden rounded-2xl border border-brand-border bg-card shadow-sm hover:shadow-lg transition-all duration-200 hover:-translate-y-1"
    >
      {/* Food image */}
      <div className="relative h-28 overflow-hidden bg-brand-surface">
        <img
          src={cuisine.image}
          alt={cuisine.label}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
        />
        {/* Gradient overlay for readability */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
        {/* Emoji badge */}
        <span className="absolute bottom-2 left-2.5 text-2xl drop-shadow-md">{cuisine.emoji}</span>
      </div>

      {/* Label row */}
      <div className="flex items-center justify-between px-3 py-2.5">
        <div>
          <p className="text-sm font-bold text-foreground leading-tight">{cuisine.label}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">{cuisine.sub}</p>
        </div>
        <ArrowRight className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary shrink-0" />
      </div>
    </Link>
  )
}

// ── UserDashboard ─────────────────────────────────────────────────────────────

function UserDashboard({ userName }: { userName: string }) {
  const firstName = userName.split(' ')[0]

  const bookingsQuery = useQuery({
    queryKey: ['my-bookings', { limit: 5 }],
    queryFn: () => getMyBookings({ limit: 5 }),
  })

  const topChefsQuery = useQuery({
    queryKey: ['top-chefs-count'],
    queryFn: () => getChefs({ minRating: 4, limit: 8 }),
  })

  const bookings = bookingsQuery.data?.data ?? []
  const topChefs = topChefsQuery.data?.data ?? []
  const activeBookings = bookings.filter((b) =>
    ['ACCEPTED', 'IN_PROGRESS', 'PENDING'].includes(b.bookingStatus),
  )
  const completedBookings = bookings.filter((b) => b.bookingStatus === 'COMPLETED').length
  const chefCountLabel = topChefsQuery.isLoading
    ? 'Loading chefs...'
    : `${topChefs.length >= 8 ? '500+' : topChefs.length > 0 ? `${topChefs.length}+` : '500+'} chefs active near you`

  return (
    <div className="flex flex-col gap-6">

      {/* ── Hero banner ──────────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary-700 via-primary-600 to-secondary-600 text-white shadow-lg">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/5 blur-3xl animate-pulse" />
        <div className="pointer-events-none absolute -bottom-12 right-20 h-48 w-48 rounded-full bg-white/5 blur-2xl" />
        <div className="pointer-events-none absolute top-6 right-48 h-20 w-20 rounded-full bg-white/10 blur-xl" />
        <div className="pointer-events-none absolute bottom-4 left-8 h-28 w-28 rounded-full bg-emerald-400/10 blur-2xl" />

        <div className="relative z-10 p-6 sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-2">
              <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight">
                {firstName}, what are you{' '}
                <br className="hidden sm:block" />
                <span className="text-green-200">craving today?</span>
              </h2>
              <p className="text-sm text-green-100/80 max-w-xs">
                Get a verified chef to cook fresh, healthy meals right at your home.
              </p>
              <div className="flex items-center gap-4 mt-1 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-green-300 animate-pulse" />
                  <span className="text-xs text-green-100">{chefCountLabel}</span>
                </div>
                {completedBookings > 0 && (
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-green-300" />
                    <span className="text-xs text-green-100">{completedBookings} meals enjoyed</span>
                  </div>
                )}
                {activeBookings.length > 0 && (
                  <div className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-300 animate-pulse" />
                    <span className="text-xs text-green-100">{activeBookings.length} active booking</span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex shrink-0 flex-col gap-2 sm:items-end mt-2 sm:mt-0">
              <Button
                asChild
                size="lg"
                className="w-full sm:w-auto bg-white text-primary-700 hover:bg-green-50 font-bold shadow-md text-sm px-6 gap-2"
              >
                <Link href="/book-chef">
                  <ChefHat className="h-4 w-4" />
                  Book a Chef
                </Link>
              </Button>
              <Link
                href="/chefs"
                className="text-center sm:text-right text-xs text-green-200 hover:text-white transition-colors flex items-center justify-center sm:justify-end gap-1"
              >
                Browse all verified chefs
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* ── Cuisine explorer ─────────────────────────────────────── */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-bold text-foreground">Explore Cuisines</h3>
          </div>
          <Link href="/book-chef" className="text-xs text-primary font-medium hover:underline flex items-center gap-1">
            All cuisines <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {CUISINES.map((c) => (
            <CuisineCard key={c.id} cuisine={c} />
          ))}
        </div>
      </div>

    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
// CHEF DASHBOARD  — Request feed with filters + detail sheet
// ══════════════════════════════════════════════════════════════════════════════

// ── ChefDashboard ─────────────────────────────────────────────────────────────

function ChefDashboard() {
  const router = useRouter()
  const { toast } = useToast()
  const queryClient = useQueryClient()
  const { onEvent } = useSocket()

  const bookingsQuery = useQuery({
    queryKey: ['my-bookings-chef', { limit: 50 }],
    queryFn: () => getMyBookings({ limit: 50 }),
    refetchInterval: 30_000, // fallback in case the socket connection drops
  })
  const feedQuery = useQuery({
    queryKey: ['open-requests-feed'],
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: BookingRequest[] }>('/api/v1/requests/open?limit=50')
      return data
    },
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    refetchInterval: 20_000,
  })

  // Live updates: as soon as a user sends a booking request, the backend emits
  // 'notification:new' to this chef's socket room — refetch immediately instead
  // of waiting for the next poll or a manual page reload.
  useEffect(() => {
    const unsubscribe = onEvent('notification:new', () => {
      queryClient.invalidateQueries({ queryKey: ['my-bookings-chef'] })
    })
    return unsubscribe
  }, [onEvent, queryClient])

  const [actioningBooking, setActioningBooking] = useState<string | null>(null)
  const [actioningFeedId, setActioningFeedId]   = useState<string | null>(null)
  const [skippedFeedIds, setSkippedFeedIds]     = useState<Set<string>>(new Set())

  const bookings  = bookingsQuery.data?.data ?? []
  const allReqs   = feedQuery.data?.data ?? []

  // New Offers = pending bookings (sent offer, awaiting user confirmation)
  const newOffers = bookings.filter((b) => b.bookingStatus === 'PENDING')

  // Requests this chef has already accepted
  const acceptedBookings = bookings.filter((b) => b.bookingStatus === 'ACCEPTED')

  // Open feed, minus anything the chef has just rejected locally
  const openFeed = allReqs.filter((r) => !skippedFeedIds.has(r.id))

  async function handleFeedAccept(request: BookingRequest) {
    setActioningFeedId(request.id)
    try {
      const res = await createOffer({ requestId: request.id, agreedPrice: request.budget })
      const bookingId = res.data?.id ?? ''
      const dish = encodeURIComponent(request.dishName)
      router.push(`/offer-sent?dish=${dish}&price=${request.budget}&bookingId=${bookingId}`)
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Could not accept request',
        description: getErrorMessage(err, 'Please try again.'),
      })
      setActioningFeedId(null)
    }
  }

  function handleFeedReject(request: BookingRequest) {
    setSkippedFeedIds((prev) => new Set(prev).add(request.id))
    toast({ title: 'Request skipped', description: `"${request.dishName}" remains open for other chefs.` })
  }

  async function handleOfferAccept(bookingId: string) {
    setActioningBooking(bookingId)
    try {
      await acceptBooking(bookingId)
      await bookingsQuery.refetch()
      toast({ title: 'Booking accepted!', description: 'Get ready to cook.' })
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Could not accept booking',
        description: getErrorMessage(err, 'Please try again.'),
      })
    } finally {
      setActioningBooking(null)
    }
  }

  async function handleOfferReject(bookingId: string) {
    setActioningBooking(bookingId)
    try {
      await rejectBooking(bookingId)
      await bookingsQuery.refetch()
      toast({ title: 'Booking declined.', description: 'The customer has been notified.' })
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Could not decline booking',
        description: getErrorMessage(err, 'Please try again.'),
      })
    } finally {
      setActioningBooking(null)
    }
  }

  return (
    <div className="flex flex-col gap-6">

      {/* ── Accepted orders count banner — always visible the moment the chef opens the page ── */}
      <div
        className={cn(
          'flex items-center gap-4 rounded-2xl border px-4 py-3.5',
          acceptedBookings.length > 0
            ? 'border-primary/30 bg-primary/5'
            : 'border-brand-border bg-card',
        )}
      >
        <div
          className={cn(
            'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl',
            acceptedBookings.length > 0 ? 'bg-primary/15' : 'bg-brand-surface',
          )}
        >
          <CheckCircle2
            className={cn('h-5 w-5', acceptedBookings.length > 0 ? 'text-primary' : 'text-muted-foreground')}
          />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-2xl font-extrabold tabular-nums text-foreground leading-tight">
            {bookingsQuery.isLoading ? <Skeleton className="h-7 w-10" /> : acceptedBookings.length}
          </p>
          <p className="text-xs font-medium text-muted-foreground">
            {acceptedBookings.length === 0
              ? 'No accepted orders yet'
              : `Order${acceptedBookings.length !== 1 ? 's' : ''} you've accepted`}
          </p>
        </div>
      </div>

      {/* ── Accepted Requests section ─────────────────────────────── */}
      {(bookingsQuery.isLoading || acceptedBookings.length > 0) && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-primary" />
              <h2 className="text-sm font-bold text-foreground">Accepted Requests</h2>
              {acceptedBookings.length > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-white tabular-nums">
                  {acceptedBookings.length}
                </span>
              )}
            </div>
            <Button asChild variant="ghost" size="sm" className="gap-1 text-xs">
              <Link href="/bookings">View all <ArrowRight className="h-3 w-3" /></Link>
            </Button>
          </div>

          {bookingsQuery.isLoading ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[0, 1].map((i) => (
                <div key={i} className="rounded-2xl border border-brand-border bg-card p-3.5 flex items-center gap-3">
                  <Skeleton className="h-9 w-9 rounded-xl shrink-0" />
                  <div className="flex-1 flex flex-col gap-1.5"><Skeleton className="h-4 w-40" /><Skeleton className="h-3 w-28" /></div>
                  <Skeleton className="h-8 w-20 shrink-0" />
                </div>
              ))}
            </div>
          ) : acceptedBookings.length === 0 ? (
            <div className="rounded-xl border border-dashed border-brand-border bg-brand-surface/40 py-5 text-center">
              <p className="text-sm text-muted-foreground">No accepted requests yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {acceptedBookings.filter((b) => b.request).map((b) => (
                <RequestCard
                  key={b.id}
                  request={b.request!}
                  perspective="CHEF"
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── New Offers section ─────────────────────────────────── */}
      {(bookingsQuery.isLoading || newOffers.length > 0) && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-amber-500" />
              <h2 className="text-sm font-bold text-foreground">New Requests</h2>
              {newOffers.length > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1.5 text-[10px] font-bold text-white tabular-nums">
                  {newOffers.length}
                </span>
              )}
            </div>
            <Button asChild variant="ghost" size="sm" className="gap-1 text-xs">
              <Link href="/bookings">View all <ArrowRight className="h-3 w-3" /></Link>
            </Button>
          </div>

          {bookingsQuery.isLoading ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[0, 1].map((i) => (
                <div key={i} className="rounded-2xl border border-brand-border bg-card p-3.5 flex items-center gap-3">
                  <Skeleton className="h-9 w-9 rounded-xl shrink-0" />
                  <div className="flex-1 flex flex-col gap-1.5"><Skeleton className="h-4 w-40" /><Skeleton className="h-3 w-28" /></div>
                  <Skeleton className="h-8 w-20 shrink-0" />
                </div>
              ))}
            </div>
          ) : newOffers.length === 0 ? (
            <div className="rounded-xl border border-dashed border-brand-border bg-brand-surface/40 py-5 text-center">
              <p className="text-sm text-muted-foreground">No new booking requests right now.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {newOffers.filter((b) => b.request).map((b) => (
                <RequestCard
                  key={b.id}
                  request={b.request!}
                  perspective="CHEF"
                  onAccept={() => handleOfferAccept(b.id)}
                  onReject={() => handleOfferReject(b.id)}
                  isActioning={actioningBooking === b.id}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Feed header ──────────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-base font-bold text-foreground">Requests Near You</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            {feedQuery.isLoading
              ? 'Loading requests…'
              : `${openFeed.length} open request${openFeed.length !== 1 ? 's' : ''}`}
          </p>
        </div>
      </div>

      {/* Feed grid */}
      {feedQuery.isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-brand-border bg-card p-4 flex flex-col gap-3">
              <div className="flex justify-between"><Skeleton className="h-6 w-24 rounded-full" /><Skeleton className="h-4 w-12" /></div>
              <Skeleton className="h-5 w-3/4" />
              <div className="flex gap-2"><Skeleton className="h-5 w-20 rounded-lg" /><Skeleton className="h-5 w-28 rounded-lg" /></div>
              <div className="flex justify-between border-t border-brand-border/50 pt-2"><Skeleton className="h-8 w-16" /><Skeleton className="h-7 w-24 rounded-xl" /></div>
            </div>
          ))}
        </div>
      ) : openFeed.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-brand-border bg-brand-surface/30 py-16 text-center">
          <ChefHat className="h-10 w-10 text-muted-foreground/40 mb-3" />
          <p className="text-sm font-semibold text-foreground">No requests found</p>
          <p className="text-xs text-muted-foreground mt-1 max-w-xs">
            No open requests right now. Check back soon.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {openFeed.map((r) => (
            <RequestCard
              key={r.id}
              request={r}
              perspective="CHEF"
              onAccept={handleFeedAccept}
              onReject={handleFeedReject}
              isActioning={actioningFeedId === r.id}
            />
          ))}
        </div>
      )}
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
// ADMIN DASHBOARD  (unchanged)
// ══════════════════════════════════════════════════════════════════════════════

function AdminDashboard() {
  const statsQuery = useQuery({
    queryKey: ['admin-stats'],
    queryFn: () => getStats(),
  })

  const activityQuery = useQuery({
    queryKey: ['admin-activity', { limit: 8 }],
    queryFn: () => getActivityFeed({ limit: 8 }),
  })

  const stats = statsQuery.data?.data as PlatformStats | undefined
  const activities = activityQuery.data?.data ?? []

  const activityIconMap: Record<string, React.ElementType> = {
    BOOKING: CalendarClock,
    REGISTRATION: Users,
    PAYMENT: CircleDollarSign,
    REVIEW: Star,
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total users"      value={statsQuery.isLoading || !stats ? '—' : stats.totalUsers.toLocaleString()}        icon={Users}      subtext={stats ? `+${stats.newUsersThisMonth} this month` : undefined}                    trend="up" />
        <StatCard label="Verified chefs"   value={statsQuery.isLoading || !stats ? '—' : stats.totalChefs.toLocaleString()}        icon={ChefHat}    subtext={stats ? `${stats.pendingApprovals} pending review` : undefined} />
        <StatCard label="Platform revenue" value={statsQuery.isLoading || !stats ? '—' : formatCurrency(stats.totalRevenue)}       icon={TrendingUp} subtext={stats ? `${formatCurrency(stats.revenueThisMonth)} this month` : undefined}      trend="up" />
        <StatCard label="Total bookings"   value={statsQuery.isLoading || !stats ? '—' : stats.completedBookings.toLocaleString()} icon={BookOpen}   subtext={stats ? `${stats.activeBookings} active now` : undefined} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <SectionCard
          title="Recent activity"
          className="lg:col-span-2"
          action={
            <Button variant="ghost" size="sm" asChild>
              <Link href="/admin" className="flex items-center gap-1">
                Full log <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          }
        >
          {activityQuery.isLoading ? (
            <div className="flex flex-col divide-y divide-brand-border">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-start gap-3 py-3">
                  <Skeleton className="h-8 w-8 rounded-full shrink-0" />
                  <div className="flex-1 flex flex-col gap-1.5">
                    <Skeleton className="h-4 w-56" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </div>
              ))}
            </div>
          ) : activities.length === 0 ? (
            <EmptyList message="No recent activity." />
          ) : (
            <ul className="divide-y divide-brand-border">
              {activities.map((item: ActivityItem) => {
                const Icon = activityIconMap[item.type] ?? Activity
                return (
                  <li key={item.id} className="flex items-start gap-3 py-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-surface">
                      <Icon className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-foreground leading-snug">{item.message}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{formatDate(item.createdAt)}</p>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </SectionCard>

        <SectionCard title="Admin actions">
          <div className="flex flex-col gap-2.5">
            <Button asChild className="w-full justify-start gap-2.5">
              <Link href="/admin/chefs">
                <ChefHat className="h-4 w-4" />
                Review pending chefs
                {stats?.pendingApprovals ? (
                  <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-white/20 px-1 text-xs font-semibold tabular-nums">
                    {stats.pendingApprovals}
                  </span>
                ) : null}
              </Link>
            </Button>
            <Button asChild variant="outline" className="w-full justify-start gap-2.5">
              <Link href="/admin/users"><Users className="h-4 w-4" /> Manage users</Link>
            </Button>
            <Button asChild variant="outline" className="w-full justify-start gap-2.5">
              <Link href="/admin/payments"><CircleDollarSign className="h-4 w-4" /> Revenue report</Link>
            </Button>
            <Button asChild variant="outline" className="w-full justify-start gap-2.5">
              <Link href="/admin/bookings"><BookOpen className="h-4 w-4" /> All bookings</Link>
            </Button>
          </div>
        </SectionCard>
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
// Root dashboard page  — now wrapped in DashboardLayout
// ══════════════════════════════════════════════════════════════════════════════

export default function DashboardPage() {
  const router = useRouter()
  const { user, isAuthenticated, isHydrated, hydrateFromStorage } = useAuthStore()

  useEffect(() => { hydrateFromStorage() }, [hydrateFromStorage])

  useEffect(() => {
    if (isHydrated && !isAuthenticated) router.replace('/login')
  }, [isHydrated, isAuthenticated, router])

  if (!isHydrated || !user) return null

  const role = user.role

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6 animate-fade-in">
        {role === 'USER'  && <UserDashboard userName={user.name} />}
        {role === 'CHEF'  && <ChefDashboard />}
        {role === 'ADMIN' && <AdminDashboard />}
      </div>
    </DashboardLayout>
  )
}
