'use client'

import * as React from 'react'
import { AlertTriangle, Ban, CheckCircle2, Clock, Loader2, Wallet } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/hooks/useToast'
import { cancelBooking, getCancellationPreview } from '@/services/booking.service'
import type { CancellationPreview } from '@/services/booking.service'
import type { Booking } from '@/types'
import { cn } from '@/lib/utils'

// Mirrors CANCELLATION_TIERS on the server (backend/src/utils/cancellationPolicy.util.ts).
// Display only — the server always computes the real fee.
const POLICY_ROWS: Array<{ range: string; fee: string; fromHours: number; toHours: number }> = [
  { range: 'First 12 hours', fee: 'Free', fromHours: 0, toHours: 12 },
  { range: '12 – 20 hours', fee: '1.5%', fromHours: 12, toHours: 20 },
  { range: '20 – 25 hours', fee: '5%', fromHours: 20, toHours: 25 },
  { range: '25 – 48 hours', fee: '10%', fromHours: 25, toHours: 48 },
  { range: 'After 48 hours', fee: '15%', fromHours: 48, toHours: Infinity },
]

const inr = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`

function formatHours(h: number) {
  const hrs = Math.floor(h)
  const mins = Math.round((h - hrs) * 60)
  return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`
}

interface CancelBookingDialogProps {
  bookingId: string | null
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Called with the updated booking after a successful cancellation */
  onCancelled?: (booking: Booking) => void
}

export function CancelBookingDialog({
  bookingId,
  open,
  onOpenChange,
  onCancelled,
}: CancelBookingDialogProps) {
  const { toast } = useToast()
  const [preview, setPreview] = React.useState<CancellationPreview | null>(null)
  const [loading, setLoading] = React.useState(false)
  const [submitting, setSubmitting] = React.useState(false)
  const [reason, setReason] = React.useState('')

  React.useEffect(() => {
    if (!open || !bookingId) return
    let alive = true
    setPreview(null)
    setReason('')
    setLoading(true)
    getCancellationPreview(bookingId)
      .then((res) => alive && setPreview(res.data))
      .catch(() => {
        if (!alive) return
        toast({ title: 'Could not load cancellation details', variant: 'destructive' })
        onOpenChange(false)
      })
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, bookingId])

  const reasonOk = reason.trim().length >= 5

  async function confirm() {
    if (!bookingId || !reasonOk) return
    setSubmitting(true)
    try {
      const res = await cancelBooking(bookingId, reason.trim())
      toast({
        title: 'Booking cancelled',
        description: preview?.role === 'CHEF'
          ? preview.walletPenalty > 0
            ? `${inr(preview.walletPenalty)} was deducted from your wallet.`
            : 'No penalty applied.'
          : preview && preview.walletDeduction > 0
            ? `${inr(preview.walletDeduction)} was deducted from your wallet.`
            : preview && preview.refundAmount > 0
              ? `Refund of ${inr(preview.refundAmount)} is on its way.`
              : undefined,
      })
      onOpenChange(false)
      onCancelled?.(res.data)
    } catch (err) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Failed to cancel booking'
      toast({ title: 'Could not cancel', description: msg, variant: 'destructive' })
    } finally {
      setSubmitting(false)
    }
  }

  const isChef = preview?.role === 'CHEF'
  const hours = preview?.hoursSinceAccepted ?? 0

  return (
    <Dialog open={open} onOpenChange={(v) => !submitting && onOpenChange(v)}>
      <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto rounded-3xl border-border bg-white p-0 shadow-card-xl">
        <DialogHeader className="space-y-1.5 border-b border-border/70 px-6 pb-4 pt-6 text-left">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-red-50 text-red-600">
            <Ban className="h-5 w-5" aria-hidden="true" />
          </div>
          <DialogTitle className="font-display text-xl font-bold">Cancel this booking?</DialogTitle>
          <DialogDescription>
            {isChef
              ? 'The customer will be refunded in full and the request goes back to other chefs.'
              : 'Cancel early and it is free — the longer you wait, the less you get back.'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 px-6 pb-6">
          {loading || !preview ? (
            <div className="flex justify-center py-10">
              <Loader2 className="h-6 w-6 animate-spin text-primary" aria-label="Loading" />
            </div>
          ) : (
            <>
              {/* Outcome banner */}
              {!preview.wasAccepted ? (
                <div className="flex gap-3 rounded-2xl border border-primary-200 bg-primary-50 p-4">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-primary-900">Free to cancel</p>
                    <p className="text-sm text-primary-800/80">
                      The chef hasn&apos;t accepted yet, so nothing is charged.
                    </p>
                  </div>
                </div>
              ) : preview.isFree ? (
                <div className="flex gap-3 rounded-2xl border border-primary-200 bg-primary-50 p-4">
                  <Clock className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-primary-900">Free cancellation</p>
                    <p className="text-sm text-primary-800/80">
                      {formatHours(preview.freeHoursRemaining)} left in your free window
                      {isChef ? ' — no penalty.' : ' — you get a full refund.'}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-amber-900">
                      Cancellation fee applies ({preview.feePercent}%)
                    </p>
                    <p className="text-sm text-amber-800/80">
                      The free window ended — it&apos;s been {formatHours(hours)} since the booking was accepted.
                    </p>
                  </div>
                </div>
              )}

              {/* Money summary */}
              <dl className="space-y-2 rounded-2xl bg-muted/60 p-4 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Booking amount</dt>
                  <dd className="font-medium tabular-nums">{inr(preview.agreedPrice)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Cancellation fee</dt>
                  <dd className={cn('font-medium tabular-nums', preview.fee > 0 && 'text-red-600')}>
                    {preview.fee > 0 ? `− ${inr(preview.fee)}` : '₹0'}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-border/70 pt-2">
                  {isChef ? (
                    <>
                      <dt className="flex items-center gap-1.5 font-semibold">
                        <Wallet className="h-4 w-4 text-primary" aria-hidden="true" /> Deducted from your wallet
                      </dt>
                      <dd className={cn('font-display text-base font-bold tabular-nums', preview.walletPenalty > 0 ? 'text-red-600' : 'text-primary')}>
                        {inr(preview.walletPenalty)}
                      </dd>
                    </>
                  ) : (
                    <>
                      <dt className="font-semibold">
                        {preview.walletDeduction > 0
                          ? 'Deducted from your wallet'
                          : preview.refundAmount > 0 ? 'You get back' : 'Refund'}
                      </dt>
                      <dd className={cn('font-display text-base font-bold tabular-nums',
                        preview.walletDeduction > 0 ? 'text-red-600' : 'text-primary')}>
                        {preview.walletDeduction > 0
                          ? inr(preview.walletDeduction)
                          : preview.refundAmount > 0 ? inr(preview.refundAmount) : 'Nothing to refund'}
                      </dd>
                    </>
                  )}
                </div>
              </dl>

              {/* Fee schedule */}
              {preview.wasAccepted && (
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Cancellation schedule (since booking accepted)
                  </p>
                  <ul className="divide-y divide-border/70 overflow-hidden rounded-2xl border border-border/80 text-sm">
                    {POLICY_ROWS.map((row) => {
                      const active = hours >= row.fromHours && hours < row.toHours
                      return (
                        <li
                          key={row.range}
                          className={cn(
                            'flex items-center justify-between px-4 py-2',
                            active ? 'bg-primary-50 font-semibold text-primary-900' : 'text-muted-foreground',
                          )}
                        >
                          <span>
                            {row.range}
                            {active && (
                              <span className="ml-2 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                                You are here
                              </span>
                            )}
                          </span>
                          <span className="tabular-nums">{row.fee}</span>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )}

              <div>
                <label htmlFor="cancel-reason" className="mb-1.5 block text-sm font-medium">
                  Reason <span className="font-normal text-red-600">*</span>
                  <span className="ml-1 font-normal text-muted-foreground">(only visible to our admin team)</span>
                </label>
                <Textarea
                  id="cancel-reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  maxLength={500}
                  required
                  aria-required="true"
                  placeholder={isChef ? 'e.g. Emergency, unwell…' : 'Tell us why you are cancelling'}
                  className="min-h-[72px] rounded-xl border-input bg-white"
                />
              </div>

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
                  Keep booking
                </Button>
                <Button
                  variant="destructive"
                  onClick={confirm}
                  disabled={submitting || !preview.canCancel || !reasonOk}
                  className="gap-2"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  {preview.fee > 0 ? `Cancel & pay ${inr(preview.fee)}` : 'Yes, cancel booking'}
                </Button>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
