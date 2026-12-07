'use client'

import * as React from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { Banknote, CheckCircle2, Loader2, QrCode, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useToast } from '@/hooks/useToast'
import { confirmCashReceived } from '@/services/wallet.service'
import { PaymentMethodPicker } from '@/components/payments/PaymentMethodPicker'
import { inr } from '@/components/wallet/WalletPanel'
import { BookingStatus } from '@/types'
import type { Booking, Payment } from '@/types'

const METHOD_LABEL: Record<string, string> = {
  WALLET: 'Wallet',
  CASH: 'Pay at delivery',
  RAZORPAY: 'Online (Razorpay)',
  STRIPE: 'Card (Stripe)',
}

interface Props {
  booking: Booking
  payment: Payment | null
  role: 'USER' | 'CHEF'
  onChanged: () => void
}

export function BookingPaymentCard({ booking, payment, role, onChanged }: Props) {
  const { toast } = useToast()
  const [pickerOpen, setPickerOpen] = React.useState(false)
  const [busy, setBusy] = React.useState(false)

  const status = booking.bookingStatus
  if (status === BookingStatus.CANCELLED || status === BookingStatus.REJECTED) return null

  const paid = (payment?.paymentStatus as string | undefined) === 'COMPLETED'
  const refunded = (payment?.paymentStatus as string | undefined) === 'REFUNDED'
  const pendingDelivery = payment?.paymentMethod === 'CASH' && !paid && !refunded
  const jobStarted = status === BookingStatus.IN_PROGRESS || status === BookingStatus.COMPLETED
  const amount = booking.agreedPrice

  async function cashReceived() {
    setBusy(true)
    try {
      await confirmCashReceived(booking.id)
      toast({
        title: 'Cash payment confirmed',
        description: 'Platform commission was deducted from your wallet.',
      })
      onChanged()
    } catch (e) {
      const m = (e as { response?: { data?: { message?: string } } })?.response?.data?.message
      toast({ title: 'Could not confirm', description: m ?? 'Please try again', variant: 'destructive' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="rounded-2xl shadow-card">
      <CardHeader>
        <CardTitle>Payment</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Amount</span>
          <span className="font-semibold tabular-nums">{inr(amount)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Method</span>
          <span className="font-medium">
            {payment ? METHOD_LABEL[payment.paymentMethod] ?? payment.paymentMethod : 'Not chosen yet'}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Status</span>
          <span className={paid ? 'font-semibold text-primary' : 'font-medium'}>
            {paid ? 'Paid' : refunded ? 'Refunded' : pendingDelivery ? 'Due at delivery' : 'Unpaid'}
          </span>
        </div>

        {/* CUSTOMER */}
        {role === 'USER' && !paid && !refunded && (
          <>
            {pendingDelivery && jobStarted && (
              <p className="rounded-xl bg-primary-50 px-3 py-2 text-xs text-primary-800">
                Your chef is here. You can pay instantly from your wallet, or hand over cash.
              </p>
            )}
            <Button onClick={() => setPickerOpen(true)} className="w-full gap-2">
              <Wallet className="h-4 w-4" aria-hidden="true" />
              {pendingDelivery ? (jobStarted ? 'Pay now' : 'Change payment method') : 'Choose payment method'}
            </Button>
            <PaymentMethodPicker
              bookingId={booking.id}
              amount={amount}
              open={pickerOpen}
              onOpenChange={setPickerOpen}
              onDone={onChanged}
            />
          </>
        )}
        {role === 'USER' && paid && (
          <p className="flex items-center gap-2 rounded-xl bg-primary-50 px-3 py-2 text-xs text-primary-800">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Payment received. Thank you!
          </p>
        )}

        {/* CHEF */}
        {role === 'CHEF' && pendingDelivery && jobStarted && (
          <div className="space-y-3 rounded-2xl border border-border bg-white p-4 text-center">
            <p className="flex items-center justify-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <QrCode className="h-4 w-4" aria-hidden="true" /> Collect {inr(amount)}
            </p>
            <div className="mx-auto w-fit rounded-xl border border-border p-3">
              <QRCodeSVG value={`chefondemand://pay?booking=${booking.id}&amount=${amount}`} size={140} />
            </div>
            <p className="text-xs text-muted-foreground">
              The customer pays by UPI or wallet and it lands in your wallet automatically. Got cash instead?
            </p>
            <Button variant="outline" onClick={cashReceived} disabled={busy} className="w-full gap-2">
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Banknote className="h-4 w-4" aria-hidden="true" />
              )}
              Cash received
            </Button>
            <p className="text-[11px] text-muted-foreground">
              With cash, the platform commission is deducted from your wallet.
            </p>
          </div>
        )}
        {role === 'CHEF' && payment?.paymentMethod === 'WALLET' && paid && (
          <p className="rounded-xl bg-primary-50 px-3 py-2 text-xs text-primary-800">
            {status === BookingStatus.COMPLETED
              ? `${inr(payment.chefAmount)} was added to your wallet.`
              : `${inr(payment.chefAmount)} is held safely and lands in your wallet when you complete the job.`}
          </p>
        )}
      </CardContent>
    </Card>
  )
}
