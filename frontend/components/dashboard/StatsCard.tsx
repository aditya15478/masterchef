'use client'

import * as React from 'react'
import { type LucideIcon, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/card'

// ── Props ─────────────────────────────────────────────────────

interface StatsCardProps {
  title: string
  value: string | number
  /** Optional secondary detail under the value */
  subtitle?: string
  icon: LucideIcon
  /** Change percentage; positive = up, negative = down, 0 = neutral */
  change?: number
  /** Short label for the change, e.g. "vs last month" */
  changeLabel?: string
  /** Colour accent for the icon container */
  accent?: 'orange' | 'amber' | 'green' | 'blue' | 'red' | 'purple'
  className?: string
}

// ── Accent palette ────────────────────────────────────────────

const ACCENT_CLASSES: Record<
  NonNullable<StatsCardProps['accent']>,
  { bg: string; text: string }
> = {
  orange: { bg: 'bg-primary-100', text: 'text-primary-700' },
  amber:  { bg: 'bg-amber-50',    text: 'text-amber-600' },
  green:  { bg: 'bg-primary-100', text: 'text-primary-700' },
  blue:   { bg: 'bg-primary-100', text: 'text-primary-700' },
  red:    { bg: 'bg-red-50',      text: 'text-red-600' },
  purple: { bg: 'bg-primary-100', text: 'text-primary-700' },
}

// ── StatsCard ─────────────────────────────────────────────────

export function StatsCard({
  title,
  value,
  subtitle,
  icon: Icon,
  change,
  changeLabel = 'vs last month',
  accent = 'orange',
  className,
}: StatsCardProps) {
  const { bg, text } = ACCENT_CLASSES[accent]

  const isUp   = change !== undefined && change > 0
  const isDown = change !== undefined && change < 0

  return (
    <Card className={cn('rounded-2xl shadow-card hover:-translate-y-0.5 hover:shadow-card-md transition-all duration-200', className)}>
      <CardContent className="p-4 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          {/* Icon */}
          <div className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-full', bg)}>
            <Icon className={cn('h-5 w-5', text)} aria-hidden="true" />
          </div>

          {/* Change pill */}
          {change !== undefined && (
            <span
              className={cn(
                'inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums',
                isUp   && 'bg-primary-50 text-primary-700 border border-primary-200',
                isDown && 'bg-red-50 text-red-700 border border-red-200',
                !isUp && !isDown && 'bg-muted text-muted-foreground border border-border',
              )}
            >
              {isUp   && <TrendingUp  className="h-3 w-3" aria-hidden="true" />}
              {isDown && <TrendingDown className="h-3 w-3" aria-hidden="true" />}
              {!isUp && !isDown && <Minus className="h-3 w-3" aria-hidden="true" />}
              {Math.abs(change)}%
            </span>
          )}
        </div>

        {/* Value + title */}
        <div className="mt-4 space-y-1">
          <p className="truncate font-display text-2xl font-bold tabular-nums tracking-tight text-foreground sm:text-3xl">
            {value}
          </p>
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          {subtitle && (
            <p className="text-xs text-muted-foreground/70">{subtitle}</p>
          )}
        </div>

        {/* Change label */}
        {change !== undefined && changeLabel && (
          <p className="mt-2 text-xs text-muted-foreground/60">{changeLabel}</p>
        )}
      </CardContent>
    </Card>
  )
}
