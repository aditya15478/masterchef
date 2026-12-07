'use client'

import * as React from 'react'
import Link from 'next/link'
import { IndianRupee, ArrowRight, CreditCard, Wallet } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/card'
import { PaymentStatusBadge } from '@/components/common/StatusBadge'
import type { Payment } from '@/types'

// ── Props ─────────────────────────────────────────────────────

interface PaymentCardProps {
  payment: Payment
  perspective: 'USER' | 'CHEF' | 'ADMIN'
  className?: string
}

// ── Helpers ───────────────────────────────────────────────────

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

const PAYMENT_METHOD_ICONS: Record<string, React.ElementType> = {
  CARD:   CreditCard,
  UPI:    Wallet,
  WALLET: Wallet,
}

// ── PaymentCard ───────────────────────────────────────────────

export function PaymentCard({ payment, perspective, className }: PaymentCardProps) {
  const MethodIcon = PAYMENT_METHOD_ICONS[payment.paymentMethod.toUpperCase()] ?? IndianRupee
  const relevantAmount = perspective === 'CHEF' ? payment.chefAmount : payment.amount

  return (
    <Card className={cn('rounded-2xl border-border bg-white shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-md', className)}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-4">
          {/* Left: icon + id */}
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 ring-1 ring-primary-100">
              <MethodIcon className="h-4.5 w-4.5 text-primary" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {payment.paymentMethod}
              </p>
              {payment.transactionId && (
                <p className="truncate text-[11px] font-mono text-muted-foreground/70 max-w-[160px]">
                  {payment.transactionId}
                </p>
              )}
            </div>
          </div>

          {/* Right: status badge */}
          <PaymentStatusBadge status={payment.paymentStatus} />
        </div>

        {/* Amount row */}
        <div className="mt-4 flex items-end justify-between gap-2">
          <div>
            <p className="text-xs text-muted-foreground">
              {perspective === 'CHEF' ? 'Your earnings' : 'Total paid'}
            </p>
            <p className="flex items-center gap-0.5 font-display text-2xl font-bold tabular-nums text-primary">
              <IndianRupee className="h-4 w-4 shrink-0" aria-hidden="true" />
              {relevantAmount.toLocaleString('en-IN')}
            </p>
          </div>

          {/* Admin breakdown */}
          {perspective === 'ADMIN' && (
            <div className="text-right text-xs text-muted-foreground space-y-0.5">
              <p>
                Platform fee:{' '}
                <span className="font-medium tabular-nums text-foreground">
                  ₹{payment.platformFee.toLocaleString('en-IN')}
                </span>
              </p>
              <p>
                Chef amount:{' '}
                <span className="font-medium tabular-nums text-foreground">
                  ₹{payment.chefAmount.toLocaleString('en-IN')}
                </span>
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
          <time
            dateTime={payment.createdAt}
            className="text-xs tabular-nums text-muted-foreground"
          >
            {formatDate(payment.createdAt)}
          </time>
          {payment.booking && (
            <Link
              href={`/bookings/${payment.bookingId}`}
              className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              View booking
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
