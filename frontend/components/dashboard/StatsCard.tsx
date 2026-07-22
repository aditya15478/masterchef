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
  orange: { bg: 'bg-orange-100 dark:bg-orange-900/30', text: 'text-orange-600 dark:text-orange-400' },
  amber:  { bg: 'bg-amber-100 dark:bg-amber-900/30',  text: 'text-amber-600 dark:text-amber-400' },
  green:  { bg: 'bg-green-100 dark:bg-green-900/30',  text: 'text-green-600 dark:text-green-400' },
  blue:   { bg: 'bg-blue-100 dark:bg-blue-900/30',    text: 'text-blue-600 dark:text-blue-400' },
  red:    { bg: 'bg-red-100 dark:bg-red-900/30',      text: 'text-red-600 dark:text-red-400' },
  purple: { bg: 'bg-purple-100 dark:bg-purple-900/30',text: 'text-purple-600 dark:text-purple-400' },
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
    <Card className={cn('shadow-card hover:shadow-card-md transition-shadow duration-200', className)}>
      <CardContent className="p-4 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          {/* Icon */}
          <div className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-lg', bg)}>
            <Icon className={cn('h-5 w-5', text)} aria-hidden="true" />
          </div>

          {/* Change pill */}
          {change !== undefined && (
            <span
              className={cn(
                'inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums',
                isUp   && 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
                isDown && 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
                !isUp && !isDown && 'bg-brand-muted text-muted-foreground',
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
          <p className="truncate text-xl font-bold tabular-nums tracking-tight text-foreground sm:text-2xl">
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
