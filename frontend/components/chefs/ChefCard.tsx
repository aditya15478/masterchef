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
        'shadow-card transition-shadow duration-200',
        href && 'hover:shadow-card-md cursor-pointer',
        className,
      )}
    >
      <CardContent className="p-5">
        {/* Avatar + availability */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <Avatar className="h-12 w-12">
              <AvatarImage src={chef.user?.profileImage ?? undefined} alt={name} />
              <AvatarFallback className="text-sm font-semibold">
                {initials(name)}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-semibold text-foreground">{name}</p>
              <p className="text-xs text-muted-foreground">
                {chef.experienceYears} yr{chef.experienceYears !== 1 ? 's' : ''} experience
              </p>
            </div>
          </div>
          <AvailabilityStatusBadge status={chef.availabilityStatus} />
        </div>

        {/* Rating */}
        <div className="mt-3 flex items-center gap-2">
          {renderStars(chef.rating)}
          <span className="text-xs font-medium tabular-nums text-foreground">
            {chef.rating.toFixed(1)}
          </span>
          <span className="text-xs text-muted-foreground">
            ({chef.reviewsCount.toLocaleString('en-IN')} reviews)
          </span>
        </div>

        {/* Specialties */}
        {chef.specialties.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {chef.specialties.slice(0, 4).map((s) => (
              <Badge key={s} variant="outline" className="gap-1 text-xs">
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
        className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg"
        aria-label={`View profile for ${name}`}
      >
        {inner}
      </Link>
    )
  }

  return inner
}
