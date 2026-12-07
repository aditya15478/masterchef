'use client'

import * as React from 'react'
import { createPortal } from 'react-dom'
import { ChefHat, IndianRupee, Loader2, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import type { BookingRequest } from '@/types'

// ── Helpers ───────────────────────────────────────────────────

function fmtTime(t: string): string {
  const [hStr, mStr] = t.split(':')
  const h = parseInt(hStr ?? '0', 10)
  const ampm = h >= 12 ? 'PM' : 'AM'
  return `${h % 12 || 12}:${(mStr ?? '00').padStart(2, '0')} ${ampm}`
}

function parseDishName(raw: string) {
  // Format: "Butter Chicken (dinner) — Less spicy; no onion / garlic"
  const mealMatch = raw.match(/\(([^)]+)\)/)
  const meal = mealMatch ? mealMatch[1] : null
  const parts = raw.split(' — ')
  const dish = (parts[0] ?? raw).replace(/\s*\([^)]+\)$/, '').trim()
  const notes = parts.slice(1).join(' — ').trim() || null
  return { dish, meal, notes }
}

function parseIngredients(list: string[]) {
  const userLine   = list.find((i) => i.toLowerCase().startsWith('user has:'))
  const chefLine    = list.find((i) => i.toLowerCase().startsWith('chef brings:'))
  const userHas     = userLine  ? userLine.replace(/^user has:\s*/i, '').trim()   : null
  const chefBrings  = chefLine  ? chefLine.replace(/^chef brings:\s*/i, '').trim() : null
  return { userHas, chefBrings }
}

// ── Props ─────────────────────────────────────────────────────

interface RequestDetailModalProps {
  request: BookingRequest
  onClose: () => void
  onAccept?: () => void
  onReject?: () => void
  isActioning?: boolean
}

// ── RequestDetailModal ────────────────────────────────────────
//
// Full read-out of everything the customer filled in, so a chef can decide
// whether to accept a request without having to guess from the summary card.

export function RequestDetailModal({
  request, onClose, onAccept, onReject, isActioning,
}: RequestDetailModalProps) {
  const { dish, meal, notes } = parseDishName(request.dishName)
  const { userHas, chefBrings } = parseIngredients(request.ingredientsList ?? [])
  const dateLabel = new Date(request.date).toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })
  const customerName = request.user?.name ?? 'Customer'

  const titleId = React.useId()
  const closeButtonRef = React.useRef<HTMLButtonElement>(null)

  // Lock background scroll while the modal is open, close on Escape, and
  // move initial focus into the dialog for keyboard/screen-reader users.
  React.useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [onClose])

  const coreRows = [
    { label: 'Meal type', value: meal ? meal.charAt(0).toUpperCase() + meal.slice(1) : '—' },
    { label: 'Cuisine',   value: request.cuisine },
    { label: 'Dish',      value: dish },
    { label: 'People',    value: `${request.peopleCount} people` },
    { label: 'Date',      value: dateLabel },
    { label: 'Arrival',   value: fmtTime(request.time) },
    { label: 'Customer',  value: customerName },
  ]

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 isolate">
      {/* Backdrop */}
      <div className="fixed inset-0 -z-10 bg-primary-950/50 backdrop-blur-[6px]" onClick={onClose} />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative w-full sm:max-w-lg flex flex-col bg-white rounded-t-3xl sm:rounded-3xl overflow-hidden max-h-[92dvh] shadow-card-xl"
      >
        {/* Mobile drag handle */}
        <div className="flex justify-center pt-3 pb-1 shrink-0 sm:hidden">
          <div className="h-1 w-10 rounded-full bg-border" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 pt-4 pb-4 shrink-0 border-b border-border">
          <div className="flex-1 min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-800 ring-1 ring-primary-200 mb-2">
              {request.cuisine}
            </span>
            <h2 id={titleId} className="font-display text-2xl font-bold text-foreground leading-tight">{dish}</h2>
          </div>
          <button
            ref={closeButtonRef}
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted hover:bg-primary-100 transition-colors mt-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-4">

          {/* Core details */}
          <div className="rounded-2xl border border-border overflow-hidden divide-y divide-border bg-white">
            {coreRows.map((r) => (
              <div key={r.label} className="flex items-center justify-between px-4 py-2.5 gap-4">
                <span className="text-xs font-medium text-muted-foreground shrink-0 min-w-[80px]">{r.label}</span>
                <span className="text-sm font-semibold text-foreground text-right">{r.value}</span>
              </div>
            ))}
          </div>

          {/* Cooking preferences / special instructions */}
          {notes && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-amber-700 mb-2">
                Cooking Preferences
              </p>
              <p className="text-sm text-foreground leading-relaxed">{notes}</p>
            </div>
          )}

          {/* Ingredients */}
          {(userHas || chefBrings) && (
            <div className="rounded-2xl border border-border bg-muted p-4 flex flex-col gap-3">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Ingredients</p>
              {userHas && (
                <div>
                  <p className="text-[11px] font-semibold text-muted-foreground mb-1">Customer has at home:</p>
                  <p className="text-sm text-foreground leading-relaxed">{userHas}</p>
                </div>
              )}
              {chefBrings && (
                <div className={cn(userHas && 'pt-3 border-t border-border')}>
                  <p className="text-[11px] font-semibold text-amber-600 mb-1">You need to bring:</p>
                  <p className="text-sm font-semibold text-foreground">{chefBrings}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">₹75 per item, already included in the budget</p>
                </div>
              )}
            </div>
          )}

          {/* Fixed payment — no negotiation */}
          <div className="rounded-2xl border border-primary-200 bg-primary-50 p-4">
            <div className="flex items-center gap-2 mb-3">
              <IndianRupee className="h-4 w-4 text-primary" />
              <p className="text-xs font-bold uppercase tracking-wider text-primary">Fixed Booking Amount</p>
            </div>
            <div className="flex items-end justify-between gap-2">
              <div>
                <p className="font-display text-3xl font-extrabold text-primary tabular-nums">
                  ₹{request.budget.toLocaleString('en-IN')}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Released to you after session is completed
                </p>
              </div>
              <div className="text-right text-xs text-muted-foreground">
                <p>Platform fee (15%)</p>
                <p className="font-semibold text-foreground">
                  You earn ~₹{Math.round(request.budget * 0.85).toLocaleString('en-IN')}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Sticky footer — Accept + Reject */}
        {(onAccept || onReject) && (
          <div className="px-5 py-4 border-t border-border shrink-0 bg-white flex flex-col gap-2.5">
            <Button size="lg" className="w-full font-bold text-base gap-2 shadow-glow" onClick={onAccept} disabled={isActioning}>
              {isActioning
                ? <><Loader2 className="h-5 w-5 animate-spin" /> Accepting…</>
                : <><ChefHat className="h-5 w-5" /> Accept Request</>}
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="w-full font-medium text-muted-foreground hover:text-destructive hover:border-destructive gap-2"
              onClick={onReject}
              disabled={isActioning}
            >
              <X className="h-4 w-4" /> Reject
            </Button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
