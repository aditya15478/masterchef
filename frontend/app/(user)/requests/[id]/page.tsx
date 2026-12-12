'use client'

import * as React from 'react'
import { useParams, useRouter } from 'next/navigation'
import {
  ArrowLeft,
  Calendar,
  Clock,
  Users,
  IndianRupee,
  Tag,
  Utensils,
  Loader2,
  ChefHat,
  CheckCircle2,
  XCircle,
} from 'lucide-react'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { StatusBadge } from '@/components/common/StatusBadge'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { useAuthStore, useEffectiveRole } from '@/store/auth.store'
import { useToast } from '@/hooks/useToast'
import { apiClient } from '@/lib/axios'
import { createOffer } from '@/services/booking.service'
import { Role, RequestStatus } from '@/types'
import type { BookingRequest } from '@/types'

// ── Helpers ───────────────────────────────────────────────────

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', {
    weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
  })
}

// ── RequestDetailPage ─────────────────────────────────────────

export default function RequestDetailPage() {
  const params   = useParams<{ id: string }>()
  const router   = useRouter()
  const { user } = useAuthStore()
  const effectiveRole = useEffectiveRole()
  const { toast }= useToast()

  const [request, setRequest]   = React.useState<BookingRequest | null>(null)
  const [loading, setLoading]   = React.useState(true)
  const [isActioning, setIsActioning] = React.useState(false)

  // ── Fetch ─────────────────────────────────────────────────────

  React.useEffect(() => {
    if (!params.id) return
    apiClient.get<{ data: BookingRequest }>(`/api/v1/requests/${params.id}`)
      .then((res) => setRequest(res.data.data))
      .catch(() => toast({ title: 'Failed to load request', variant: 'destructive' }))
      .finally(() => setLoading(false))
  }, [params.id, toast])

  // ── Chef accepts/rejects the request ───────────────────────────

  const handleAccept = async () => {
    if (!request) return
    setIsActioning(true)
    try {
      const res = await createOffer({ requestId: request.id, agreedPrice: request.budget })
      const bookingId = res.data?.id ?? ''
      const dish = encodeURIComponent(request.dishName)
      router.push(`/offer-sent?dish=${dish}&price=${request.budget}&bookingId=${bookingId}`)
    } catch {
      toast({ title: 'Could not accept request', variant: 'destructive' })
      setIsActioning(false)
    }
  }

  const handleReject = () => {
    toast({ title: 'Request skipped', description: 'This request remains open for other chefs.' })
    router.push('/requests')
  }

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center py-32">
          <LoadingSpinner />
        </div>
      </DashboardLayout>
    )
  }

  if (!request) {
    return (
      <DashboardLayout>
        <div className="mx-auto max-w-md rounded-3xl border border-border bg-muted py-16 text-center text-muted-foreground">Request not found.</div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-3xl space-y-6">
        {/* Back */}
        <button
          type="button"
          onClick={() => router.back()}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-full"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back
        </button>

        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 rounded-3xl border border-border bg-muted p-5 sm:p-6">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-white shadow-glow">
              <Utensils className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <p className="eyebrow">Request</p>
              <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {request.dishName}
              </h1>
              {request.cuisine && (
                <p className="text-sm text-muted-foreground">{request.cuisine}</p>
              )}
            </div>
          </div>
          <StatusBadge status={request.status} />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          {/* Main */}
          <div className="space-y-6 lg:col-span-3">
            {/* Details card */}
            <Card className="rounded-2xl shadow-card">
              <CardHeader>
                <CardTitle>Request Details</CardTitle>
              </CardHeader>
              <CardContent>
                <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                  <div className="flex items-center gap-2.5 rounded-xl bg-muted px-3 py-2.5">
                    <Calendar className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    <dd className="tabular-nums text-foreground">{fmt(request.date)}</dd>
                  </div>
                  <div className="flex items-center gap-2.5 rounded-xl bg-muted px-3 py-2.5">
                    <Clock className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    <dd className="text-foreground">{request.time}</dd>
                  </div>
                  <div className="flex items-center gap-2.5 rounded-xl bg-muted px-3 py-2.5">
                    <Users className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    <dd className="text-foreground">{request.peopleCount} guests</dd>
                  </div>
                  <div className="flex items-center gap-2.5 rounded-xl bg-muted px-3 py-2.5">
                    <IndianRupee className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    <dd className="font-semibold tabular-nums text-foreground">
                      Budget: ₹{request.budget.toLocaleString('en-IN')}
                    </dd>
                  </div>
                </dl>

                {request.ingredientsList.length > 0 && (
                  <>
                    <Separator className="my-4" />
                    <div>
                      <div className="mb-2 flex items-center gap-1.5">
                        <Tag className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                        <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                          Requested Ingredients
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {request.ingredientsList.map((ing) => (
                          <span
                            key={ing}
                            className="rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-800 ring-1 ring-primary-200"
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

          </div>

          {/* Sidebar — Chef (or Super Admin) accept/reject */}
          {(effectiveRole === Role.CHEF || user?.role === Role.ADMIN) && request.status === RequestStatus.OPEN && (
            <div className="lg:col-span-2">
              <Card className="sticky top-28 rounded-2xl border-primary-200 shadow-card-md">
                <CardHeader>
                  <div className="flex items-center gap-2.5 rounded-xl bg-muted px-3 py-2.5">
                    <ChefHat className="h-5 w-5 text-primary" aria-hidden="true" />
                    <CardTitle>Respond to this request</CardTitle>
                  </div>
                  <CardDescription>
                    Fixed budget: ₹{request.budget.toLocaleString('en-IN')} — no negotiation needed.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  <Button
                    disabled={isActioning}
                    onClick={handleAccept}
                    className="w-full gap-2"
                  >
                    {isActioning ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    )}
                    Accept Request
                  </Button>
                  <Button
                    variant="outline"
                    disabled={isActioning}
                    onClick={handleReject}
                    className="w-full gap-2 text-destructive hover:text-destructive"
                  >
                    <XCircle className="h-4 w-4" aria-hidden="true" />
                    Reject
                  </Button>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}
