'use client'

import * as React from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft,
  MessageSquare,
  IndianRupee,
  Calendar,
  Clock,
  Users,
  Loader2,
  CheckCircle2,
  XCircle,
  PlayCircle,
  Ban,
  Star,
} from 'lucide-react'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { BookingStatusTimeline } from '@/components/bookings/BookingStatusTimeline'
import { CancelBookingDialog } from '@/components/bookings/CancelBookingDialog'
import { BookingPaymentCard } from '@/components/payments/BookingPaymentCard'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import { StatusBadge } from '@/components/common/StatusBadge'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { useAuthStore, useEffectiveRole } from '@/store/auth.store'
import { useToast } from '@/hooks/useToast'
import { apiClient } from '@/lib/axios'
import { BookingStatus, PaymentStatus, Role } from '@/types'
import type { Booking, Payment, Review } from '@/types'

// ── Helpers ───────────────────────────────────────────────────

function initials(name: string) {
  return name.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase()
}

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', {
    weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
  })
}

// ── BookingDetailPage ─────────────────────────────────────────

export default function BookingDetailPage() {
  const params   = useParams<{ id: string }>()
  const router   = useRouter()
  const { user, isAuthenticated, isHydrated, hydrateFromStorage } = useAuthStore()
  const effectiveRole = useEffectiveRole()
  const { toast }= useToast()

  React.useEffect(() => { hydrateFromStorage() }, [hydrateFromStorage])

  React.useEffect(() => {
    if (isHydrated && !isAuthenticated) router.replace('/login')
  }, [isHydrated, isAuthenticated, router])

  const [booking, setBooking]   = React.useState<Booking | null>(null)
  const [payment, setPayment]   = React.useState<Payment | null>(null)
  const [review, setReview]     = React.useState<Review | null>(null)
  const [loading, setLoading]   = React.useState(true)
  const [actioning, setActioning] = React.useState<string | null>(null)
  const [cancelOpen, setCancelOpen] = React.useState(false)
  // Ticks every minute so the "free cancellation ends in…" countdown stays live
  const [now, setNow] = React.useState(() => Date.now())
  React.useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(t)
  }, [])

  // ── Fetch ─────────────────────────────────────────────────────

  React.useEffect(() => {
    if (!params.id) return
    Promise.all([
      apiClient.get<{ data: Booking }>(`/api/v1/bookings/${params.id}`),
      apiClient.get<{ data: Payment | null }>(`/api/v1/bookings/${params.id}/payment`).catch(() => ({ data: { data: null } })),
      apiClient.get<{ data: Review | null }>(`/api/v1/bookings/${params.id}/review`).catch(() => ({ data: { data: null } })),
    ])
      .then(([bRes, pRes, rRes]) => {
        setBooking(bRes.data.data)
        setPayment(pRes.data.data)
        setReview(rRes.data.data)
      })
      .catch(() => toast({ title: 'Failed to load booking', variant: 'destructive' }))
      .finally(() => setLoading(false))
  }, [params.id, toast])

  const reloadPayment = React.useCallback(() => {
    if (!params.id) return
    Promise.all([
      apiClient.get<{ data: Booking }>(`/api/v1/bookings/${params.id}`),
      apiClient.get<{ data: Payment | null }>(`/api/v1/bookings/${params.id}/payment`).catch(() => ({ data: { data: null } })),
    ]).then(([b, p]) => { setBooking(b.data.data); setPayment(p.data.data) }).catch(() => null)
  }, [params.id])

  // ── Action handler ────────────────────────────────────────────

  const handleAction = async (action: string) => {
    if (!booking) return
    if (action === 'cancel') {
      setCancelOpen(true)
      return
    }
    setActioning(action)
    try {
      const { data } = await apiClient.post<{ data: Booking }>(
        `/api/v1/bookings/${booking.id}/${action}`,
      )
      setBooking(data.data)
      toast({ title: `Booking ${action}ed successfully` })
    } catch {
      toast({ title: `Failed to ${action} booking`, variant: 'destructive' })
    } finally {
      setActioning(null)
    }
  }

  // ── Action definitions per role + status ──────────────────────

  function getActions(b: Booking): Array<{
    label: string
    action: string
    icon: React.ElementType
    variant: 'default' | 'destructive' | 'outline'
  }> {
    const role   = effectiveRole ?? user?.role
    const status = b.bookingStatus
    if (role === Role.CHEF || role === Role.ADMIN) {
      if (status === BookingStatus.PENDING)
        return [
          { label: 'Accept',  action: 'accept',  icon: CheckCircle2, variant: 'default' },
          { label: 'Reject',  action: 'reject',  icon: XCircle,      variant: 'destructive' },
          ...(role === Role.ADMIN
            ? [{ label: 'Cancel booking', action: 'cancel', icon: Ban, variant: 'outline' as const }]
            : []),
        ]
      if (status === BookingStatus.ACCEPTED)
        return [
          { label: 'Start Job', action: 'start', icon: PlayCircle, variant: 'default' },
          { label: 'Cancel booking', action: 'cancel', icon: Ban, variant: 'destructive' },
        ]
      if (status === BookingStatus.IN_PROGRESS)
        return [{ label: 'Mark Complete', action: 'complete', icon: CheckCircle2, variant: 'default' }]
    }
    if (role === Role.USER) {
      if ([BookingStatus.PENDING, BookingStatus.ACCEPTED].includes(status))
        return [{ label: 'Cancel booking', action: 'cancel', icon: Ban, variant: 'destructive' }]
    }
    return []
  }

  if (!isHydrated || !user) return null

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center py-32">
          <LoadingSpinner />
        </div>
      </DashboardLayout>
    )
  }

  if (!booking) {
    return (
      <DashboardLayout>
        <div className="py-20 text-center">
          <p className="text-muted-foreground">Booking not found.</p>
          <Button variant="outline" className="mt-4" onClick={() => router.back()}>
            <ArrowLeft className="mr-2 h-4 w-4" /> Go back
          </Button>
        </div>
      </DashboardLayout>
    )
  }

  const activeRole = effectiveRole ?? user.role
  const otherParty = activeRole === Role.USER ? booking.chef : booking.user
  const actions    = getActions(booking)

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Back nav */}
        <button
          type="button"
          onClick={() => router.back()}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-full px-2 py-1 -ml-2"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to bookings
        </button>

        {/* Title row */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="eyebrow">Booking</p>
            <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-foreground">
              {booking.request?.dishName ?? 'Booking Details'}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Booking ID:{' '}
              <span className="font-mono text-xs">{booking.id}</span>
            </p>
          </div>
          <StatusBadge status={booking.bookingStatus} />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Left column */}
          <div className="space-y-6 lg:col-span-2">
            {/* Request info */}
            {booking.request && (
              <Card className="rounded-2xl border-border bg-white shadow-card">
                <CardHeader>
                  <CardTitle>Request Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <dl className="grid grid-cols-2 gap-3 rounded-xl bg-muted/60 p-4 text-sm">
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Dish
                      </dt>
                      <dd className="mt-0.5 font-medium text-foreground">
                        {booking.request.dishName}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Cuisine
                      </dt>
                      <dd className="mt-0.5 text-foreground">{booking.request.cuisine}</dd>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <dd className="tabular-nums text-foreground">{fmt(booking.request.date)}</dd>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <dd className="text-foreground">{booking.request.time}</dd>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Users className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <dd className="text-foreground">
                        {booking.request.peopleCount} guests
                      </dd>
                    </div>
                  </dl>

                  {booking.request.ingredientsList.length > 0 && (
                    <>
                      <Separator />
                      <div>
                        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                          Requested Ingredients
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {booking.request.ingredientsList.map((ing) => (
                            <span
                              key={ing}
                              className="rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary ring-1 ring-primary-100"
                            >
                              {ing}
                            </span>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Timeline */}
            <Card className="rounded-2xl border-border bg-white shadow-card">
              <CardHeader>
                <CardTitle>Status Timeline</CardTitle>
              </CardHeader>
              <CardContent>
                <BookingStatusTimeline currentStatus={booking.bookingStatus} />
              </CardContent>
            </Card>

            {/* Review */}
            {review && (
              <Card className="rounded-2xl border-border bg-white shadow-card">
                <CardHeader>
                  <CardTitle>Review</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`h-4 w-4 ${i < review.rating ? 'fill-amber-400 text-amber-400' : 'fill-none text-muted-foreground/30'}`}
                        aria-hidden="true"
                      />
                    ))}
                    <span className="ml-1 text-sm font-medium tabular-nums">{review.rating}/5</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{review.comment}</p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right column */}
          <div className="space-y-6">
            {/* Other party info */}
            {otherParty && (
              <Card className="rounded-2xl border-border bg-white shadow-card">
                <CardHeader>
                  <CardTitle>
                    {activeRole === Role.USER ? 'Your Chef' : 'Customer'}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-3">
                    <Avatar className="h-14 w-14 ring-2 ring-primary-100">
                      <AvatarImage
                        src={otherParty.profileImage ?? undefined}
                        alt={otherParty.name}
                      />
                      <AvatarFallback className="bg-primary-50 font-semibold text-primary">{initials(otherParty.name)}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-semibold text-foreground">{otherParty.name}</p>
                      <p className="text-xs text-muted-foreground">{otherParty.email}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Payment */}
            <Card className="rounded-2xl border-border bg-white shadow-card">
              <CardHeader>
                <CardTitle>Payment</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Agreed price</span>
                  <span className="font-display text-xl font-bold tabular-nums text-primary">
                    ₹{booking.agreedPrice.toLocaleString('en-IN')}
                  </span>
                </div>

                {payment && (
                  <>
                    <Separator />
                    <div className="space-y-1.5 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Platform fee</span>
                        <span className="tabular-nums">₹{payment.platformFee.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Chef receives</span>
                        <span className="tabular-nums">₹{payment.chefAmount.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Status</span>
                        <StatusBadge status={payment.paymentStatus} />
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {user && (activeRole === Role.USER || activeRole === Role.CHEF || user.role === Role.ADMIN) && (
              <BookingPaymentCard
                booking={booking}
                payment={payment}
                role={
                  activeRole === Role.CHEF
                    ? 'CHEF'
                    : activeRole === Role.USER
                    ? 'USER'
                    : booking.chefId === user.id
                    ? 'CHEF'
                    : 'USER'
                }
                onChanged={reloadPayment}
              />
            )}

            {/* Cancellation outcome */}
            {booking.bookingStatus === BookingStatus.CANCELLED && (
              <Card className="rounded-2xl border-red-200 bg-red-50/50 shadow-card">
                <CardHeader>
                  <CardTitle>Cancelled</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  {booking.cancelledBy && (
                    <p className="text-muted-foreground">
                      Cancelled by the {booking.cancelledBy === 'CHEF' ? 'chef' : 'customer'}
                      {booking.cancelledAt ? ` on ${new Date(booking.cancelledAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}` : ''}.
                    </p>
                  )}
                  {typeof booking.cancellationFee === 'number' && booking.cancellationFee > 0 && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        {booking.cancelledBy === 'CHEF' ? 'Penalty (from wallet)' : 'Cancellation fee'}
                      </span>
                      <span className="font-semibold tabular-nums text-red-600">
                        ₹{booking.cancellationFee.toLocaleString('en-IN')}
                      </span>
                    </div>
                  )}
                  {typeof booking.refundAmount === 'number' && booking.refundAmount > 0 && activeRole !== Role.CHEF && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Refunded</span>
                      <span className="font-semibold tabular-nums text-primary">
                        ₹{booking.refundAmount.toLocaleString('en-IN')}
                      </span>
                    </div>
                  )}
                  {booking.cancellationReason && (
                    <p className="rounded-xl bg-white p-3 text-muted-foreground">&ldquo;{booking.cancellationReason}&rdquo;</p>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Actions */}
            {actions.length > 0 && (
              <Card className="rounded-2xl border-border bg-white shadow-card">
                <CardHeader>
                  <CardTitle>Actions</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-2">
                  {booking.bookingStatus === BookingStatus.ACCEPTED && (() => {
                    const acceptedMs = new Date(booking.acceptedAt ?? booking.createdAt).getTime()
                    const hoursLeft = 12 - (now - acceptedMs) / 3_600_000
                    return hoursLeft > 0 ? (
                      <p className="rounded-xl bg-primary-50 px-3 py-2 text-xs font-medium text-primary-800">
                        Free cancellation ends in {Math.floor(hoursLeft)}h {Math.round((hoursLeft % 1) * 60)}m
                      </p>
                    ) : (
                      <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                        Free cancellation window has ended — a fee applies.
                      </p>
                    )
                  })()}
                  {actions.map(({ label, action, icon: Icon, variant }) => (
                    <Button
                      key={action}
                      variant={variant}
                      disabled={actioning === action}
                      onClick={() => handleAction(action)}
                      className="w-full gap-2"
                    >
                      {actioning === action ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      )}
                      {label}
                    </Button>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Chat link */}
            {[
              BookingStatus.ACCEPTED,
              BookingStatus.IN_PROGRESS,
              BookingStatus.COMPLETED,
            ].includes(booking.bookingStatus) && (
              <Link
                href={`/chat/${booking.id}`}
                className="flex w-full items-center justify-center gap-2 rounded-full border border-primary-200 bg-primary-50 px-4 py-3 text-sm font-semibold text-primary hover:bg-primary-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <MessageSquare className="h-4 w-4 text-primary" aria-hidden="true" />
                Open chat
              </Link>
            )}
          </div>
        </div>
      </div>
      <CancelBookingDialog
        bookingId={booking.id}
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        onCancelled={(b) => setBooking((prev) => (prev ? { ...prev, ...b } : b))}
      />
    </DashboardLayout>
  )
}
