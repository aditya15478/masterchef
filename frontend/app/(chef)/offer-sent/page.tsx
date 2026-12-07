'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import {
  CheckCircle2,
  ChefHat,
  Clock,
  MessageSquare,
  ClipboardList,
  IndianRupee,
  Sparkles,
  LayoutDashboard,
} from 'lucide-react'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

// ── What happens next steps ───────────────────────────────────────────────────

const NEXT_STEPS = [
  {
    icon: MessageSquare,
    title: 'Chat with the customer',
    desc: 'Coordinate arrival time, parking, and any final cooking preferences.',
    color: 'bg-primary-100 text-primary-700',
  },
  {
    icon: Clock,
    title: 'Prepare & arrive on time',
    desc: 'Arrive 10–15 mins early to review the kitchen before you start cooking.',
    color: 'bg-primary-100 text-primary-700',
  },
  {
    icon: ChefHat,
    title: 'Cook your best',
    desc: 'Deliver an unforgettable experience — your reviews depend on it.',
    color: 'bg-primary-100 text-primary-700',
  },
  {
    icon: CheckCircle2,
    title: 'Session complete → get paid',
    desc: 'Mark the session complete and your earnings are released instantly.',
    color: 'bg-primary text-white',
  },
]

// ── Tips ──────────────────────────────────────────────────────────────────────

const CHEF_TIPS = [
  'Message the customer within 10 minutes — fast responses build trust.',
  'Confirm ingredient availability via chat before the day of the session.',
  'Bring a neat kitchen kit: clean apron, own knife set, and basic seasoning.',
]

// ── Page ──────────────────────────────────────────────────────────────────────

export default function OfferSentPage() {
  const params = useSearchParams()
  const dish      = params.get('dish') ?? 'the requested dish'
  const priceRaw  = parseFloat(params.get('price') ?? '0')
  const bookingId = params.get('bookingId') ?? ''

  const platformFee = Math.round(priceRaw * 0.15)
  const earnings    = priceRaw - platformFee

  const [visible, setVisible] = useState(false)
  useEffect(() => { const t = setTimeout(() => setVisible(true), 60); return () => clearTimeout(t) }, [])

  function fmt(n: number) {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency', currency: 'INR', maximumFractionDigits: 0,
    }).format(n)
  }

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-lg pb-16 pt-4">

        {/* ── Animated entry wrapper ── */}
        <div
          className={cn(
            'flex flex-col items-center gap-8 transition-all duration-500',
            visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5',
          )}
        >

          {/* ── Success icon ── */}
          <div className="relative mt-4 flex h-24 w-24 items-center justify-center">
            <span className="absolute inset-0 rounded-full bg-primary-200 animate-ping opacity-40" />
            <span className="absolute inset-2 rounded-full bg-primary-100" />
            <span className="relative flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-primary-500 to-primary-700 shadow-glow">
              <CheckCircle2 className="h-11 w-11 text-white" strokeWidth={2} />
            </span>
          </div>

          {/* ── Headline ── */}
          <div className="text-center">
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-foreground">Request <span className="gradient-text">Accepted!</span></h1>
            <p className="mt-2 text-sm text-muted-foreground max-w-sm leading-relaxed">
              You&rsquo;ve accepted{' '}
              <span className="font-semibold text-foreground">{dish}</span>.{' '}
              The customer has been notified — the booking is confirmed.
            </p>
          </div>

          {/* ── Earnings summary card ── */}
          {priceRaw > 0 && (
            <div className="w-full rounded-3xl border border-primary-200 bg-primary-50 p-5 shadow-card">
              <div className="flex items-center gap-2 mb-4">
                <IndianRupee className="h-4 w-4 text-primary" />
                <p className="text-sm font-semibold text-foreground">Your earnings</p>
              </div>

              <div className="flex flex-col gap-2">
                {[
                  { label: 'Booking amount', value: fmt(priceRaw), muted: false },
                  { label: 'Platform fee (15%)', value: `− ${fmt(platformFee)}`, muted: true },
                ].map((r) => (
                  <div key={r.label} className="flex items-center justify-between text-sm">
                    <span className={r.muted ? 'text-muted-foreground' : 'text-foreground'}>{r.label}</span>
                    <span className={cn('tabular-nums font-medium', r.muted ? 'text-muted-foreground' : 'text-foreground')}>
                      {r.value}
                    </span>
                  </div>
                ))}

                <div className="mt-1 border-t border-primary-200 pt-3 flex items-center justify-between">
                  <span className="font-bold text-foreground">You take home</span>
                  <span className="font-display text-2xl font-extrabold text-primary tabular-nums">{fmt(earnings)}</span>
                </div>
              </div>

              <p className="mt-3 text-[11px] text-muted-foreground leading-relaxed">
                * Released automatically after both parties mark the session as complete.
              </p>
            </div>
          )}

          {/* ── What happens next ── */}
          <div className="w-full">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="h-4 w-4 text-primary" />
              <p className="text-sm font-semibold text-foreground">What happens next?</p>
            </div>

            <div className="flex flex-col">
              {NEXT_STEPS.map((s, i) => {
                const Icon = s.icon
                return (
                  <div key={s.title} className="flex items-start gap-4">
                    <div className="flex flex-col items-center shrink-0">
                      <div className={cn('flex h-9 w-9 items-center justify-center rounded-full', s.color)}>
                        <Icon className="h-4 w-4" />
                      </div>
                      {i < NEXT_STEPS.length - 1 && (
                        <div className="w-0.5 flex-1 min-h-[24px] bg-primary-200 my-1" />
                      )}
                    </div>
                    <div className="pb-5 pt-1.5 min-w-0">
                      <p className="text-sm font-semibold text-foreground">{s.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{s.desc}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* ── Pro tips ── */}
          <div className="w-full rounded-2xl border border-border bg-muted p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
              Pro tips
            </p>
            <ul className="flex flex-col gap-2">
              {CHEF_TIPS.map((tip) => (
                <li key={tip} className="flex items-start gap-2 text-xs text-foreground leading-relaxed">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                  {tip}
                </li>
              ))}
            </ul>
          </div>

          {/* ── CTAs ── */}
          <div className="w-full flex flex-col sm:flex-row gap-3">
            {bookingId ? (
              <Button asChild className="flex-1 gap-2">
                <Link href={`/bookings/${bookingId}`}>
                  <ClipboardList className="h-4 w-4" />
                  View Booking
                </Link>
              </Button>
            ) : (
              <Button asChild className="flex-1 gap-2">
                <Link href="/bookings">
                  <ClipboardList className="h-4 w-4" />
                  My Bookings
                </Link>
              </Button>
            )}
            <Button asChild variant="outline" className="flex-1 gap-2">
              <Link href="/dashboard">
                <LayoutDashboard className="h-4 w-4" />
                Back to Dashboard
              </Link>
            </Button>
          </div>

        </div>
      </div>
    </DashboardLayout>
  )
}
