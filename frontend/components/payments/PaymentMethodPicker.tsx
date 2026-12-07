'use client'

import * as React from 'react'
import { Banknote, CreditCard, Landmark, Loader2, Smartphone, Wallet } from 'lucide-react'
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/useToast'
import {
  getWallet, topUpWallet, payBookingFromWallet, choosePayAtDelivery,
} from '@/services/wallet.service'
import type { TopUpMethod } from '@/services/wallet.service'
import { AddMoneyForm, inr } from '@/components/wallet/WalletPanel'
import { cn } from '@/lib/utils'

type Choice = TopUpMethod | 'WALLET' | 'DELIVERY'

const OPTIONS: { id: Choice; label: string; hint: string; icon: React.ElementType }[] = [
  { id: 'UPI', label: 'UPI', hint: 'Added to your wallet, then paid automatically', icon: Smartphone },
  { id: 'NETBANKING', label: 'Netbanking', hint: 'Added to your wallet, then paid automatically', icon: Landmark },
  { id: 'CARD', label: 'Credit / Debit card', hint: 'Added to your wallet, then paid automatically', icon: CreditCard },
  { id: 'WALLET', label: 'Wallet', hint: 'Pay from your ChefOnDemand wallet balance', icon: Wallet },
  { id: 'DELIVERY', label: 'Pay at delivery', hint: 'Cash, or scan the chef’s UPI QR when the food arrives', icon: Banknote },
]

const errMsg = (e: unknown, fallback: string) =>
  (e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? fallback

interface Props {
  bookingId: string | null
  amount: number
  open: boolean
  /** Closed without paying (booking stays unpaid — can be done later from the booking page) */
  onOpenChange: (open: boolean) => void
  /** Called after a payment method was settled */
  onDone: () => void
}

export function PaymentMethodPicker({ bookingId, amount, open, onOpenChange, onDone }: Props) {
  const { toast } = useToast()
  const [choice, setChoice] = React.useState<Choice>('WALLET')
  const [balance, setBalance] = React.useState<number | null>(null)
  const [busy, setBusy] = React.useState(false)
  const [needTopUp, setNeedTopUp] = React.useState(false)

  React.useEffect(() => {
    if (!open) return
    setNeedTopUp(false)
    getWallet().then((r) => setBalance(r.data.balance)).catch(() => setBalance(0))
  }, [open])

  const shortfall = Math.max(0, Math.ceil(amount - (balance ?? 0)))

  async function payNow() {
    if (!bookingId) return
    setBusy(true)
    try {
      if (choice === 'DELIVERY') {
        await choosePayAtDelivery(bookingId)
        toast({ title: 'Pay at delivery selected', description: 'Pay the chef when the food arrives.' })
      } else if (choice === 'WALLET') {
        if (shortfall > 0) {
          setNeedTopUp(true)
          return
        }
        await payBookingFromWallet(bookingId)
        toast({ title: 'Paid from wallet', description: `${inr(amount)} paid.` })
      } else {
        if (shortfall > 0) await topUpWallet(Math.max(shortfall, 10), choice)
        await payBookingFromWallet(bookingId)
        toast({ title: 'Payment successful', description: `${inr(amount)} paid via ${choice.toLowerCase()}.` })
      }
      onOpenChange(false)
      onDone()
    } catch (e) {
      toast({ title: 'Payment failed', description: errMsg(e, 'Please try again'), variant: 'destructive' })
    } finally {
      setBusy(false)
    }
  }

  async function afterTopUp() {
    if (!bookingId) return
    setBusy(true)
    try {
      await payBookingFromWallet(bookingId)
      toast({ title: 'Paid from wallet', description: `${inr(amount)} paid.` })
      onOpenChange(false)
      onDone()
    } catch (e) {
      toast({ title: 'Payment failed', description: errMsg(e, 'Please try again'), variant: 'destructive' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto rounded-3xl bg-white">
        <DialogHeader className="text-left">
          <DialogTitle className="font-display text-xl">How would you like to pay?</DialogTitle>
          <DialogDescription>
            Total <span className="font-semibold text-foreground">{inr(amount)}</span>
            {balance !== null && <> · Wallet balance {inr(balance)}</>}
          </DialogDescription>
        </DialogHeader>

        {needTopUp ? (
          <div className="space-y-3">
            <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">
              You need {inr(shortfall)} more in your wallet. Add it and we’ll complete the payment.
            </p>
            <AddMoneyForm
              initialAmount={shortfall}
              minAmount={Math.max(shortfall, 10)}
              cta={`Add ${inr(Math.max(shortfall, 10))} & pay`}
              onDone={afterTopUp}
            />
          </div>
        ) : (
          <>
            <ul className="space-y-2" role="radiogroup" aria-label="Payment method">
              {OPTIONS.map(({ id, label, hint, icon: Icon }) => (
                <li key={id}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={choice === id}
                    onClick={() => setChoice(id)}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition',
                      choice === id ? 'border-primary bg-primary-50' : 'border-border hover:border-primary/50',
                    )}
                  >
                    <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
                      choice === id ? 'bg-primary text-white' : 'bg-muted text-muted-foreground')}>
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold">{label}</span>
                      <span className="block text-xs text-muted-foreground">{hint}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>

            {choice === 'DELIVERY' && (
              <p className="rounded-xl bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
                Cancelling later may charge a small fee, which is taken from your wallet.
              </p>
            )}

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>Pay later</Button>
              <Button onClick={payNow} disabled={busy || !bookingId} className="gap-2">
                {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {choice === 'DELIVERY' ? 'Confirm' : `Pay ${inr(amount)}`}
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
