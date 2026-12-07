'use client'

import * as React from 'react'
import Link from 'next/link'
import { Star, Award } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { AvailabilityStatusBadge } from '@/components/common/StatusBadge'
import type { ChefProfile } from '@/types'

// ── Props ─────────────────────────────────────────────────────

interface ChefCardProps {
  chef: ChefProfile
  className?: string
  /** If provided, wraps the card in an anchor to this href */
  href?: string
}

// ── Helpers ───────────────────────────────────────────────────

function initials(name: string): string {
  return name.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase()
}

function renderStars(rating: number) {
  const full  = Math.floor(rating)
  const frac  = rating - full
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }).map((_, i) => {
        const filled = i < full
        const half   = !filled && i === full && frac >= 0.5
        return (
          <Star
            key={i}
            className={cn(
              'h-3.5 w-3.5',
              filled || half ? 'fill-amber-400 text-amber-400' : 'fill-none text-muted-foreground/30',
            )}
            aria-hidden="true"
          />
        )
      })}
    </span>
  )
}

// ── ChefCard ──────────────────────────────────────────────────

export function ChefCard({ chef, className, href }: ChefCardProps) {
  const name = chef.user?.name ?? 'Chef'

  const inner = (
    <Card
      className={cn(
        'overflow-hidden rounded-2xl border-border/70 shadow-card transition-all duration-200',
        href && 'cursor-pointer hover:-translate-y-0.5 hover:shadow-card-lg',
        className,
      )}
    >
      <div className="h-16 bg-gradient-to-br from-primary-100 via-primary-50 to-white" aria-hidden="true" />
      <CardContent className="-mt-9 p-5 pt-0">
        <div className="flex items-end justify-between gap-3">
          <Avatar className="h-[72px] w-[72px] border-4 border-white shadow-card">
            <AvatarImage src={chef.user?.profileImage ?? undefined} alt={name} />
            <AvatarFallback className="bg-primary-100 text-lg font-semibold text-primary-800">
              {initials(name)}
            </AvatarFallback>
          </Avatar>
          <AvailabilityStatusBadge status={chef.availabilityStatus} />
        </div>

        <div className="mt-3">
          <p className="font-display text-base font-semibold text-foreground">{name}</p>
          <p className="text-xs text-muted-foreground">
            {chef.experienceYears} yr{chef.experienceYears !== 1 ? 's' : ''} experience
          </p>
        </div>

        <div className="mt-3 flex items-center gap-2">
          {renderStars(chef.rating)}
          <span className="text-xs font-semibold tabular-nums text-foreground">
            {chef.rating.toFixed(1)}
          </span>
          <span className="text-xs text-muted-foreground">
            ({chef.reviewsCount.toLocaleString('en-IN')} reviews)
          </span>
        </div>

        {chef.specialties.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {chef.specialties.slice(0, 4).map((s) => (
              <Badge key={s} variant="outline" className="gap-1 rounded-full border-primary-200 bg-primary-50 text-xs text-primary-800">
                <Award className="h-2.5 w-2.5 shrink-0 text-primary" aria-hidden="true" />
                {s}
              </Badge>
            ))}
            {chef.specialties.length > 4 && (
              <span className="self-center text-xs text-muted-foreground">
                +{chef.specialties.length - 4}
              </span>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )

  if (href) {
    return (
      <Link
        href={href}
        className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-2xl"
        aria-label={`View profile for ${name}`}
      >
        {inner}
      </Link>
    )
  }

  return inner
}
