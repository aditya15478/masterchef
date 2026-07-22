import * as React from 'react'
import { Badge } from '@/components/ui/badge'
import { BookingStatus, PaymentStatus, RequestStatus, AvailabilityStatus } from '@/types'
import type { BadgeProps } from '@/components/ui/badge'

// ── Booking Status ────────────────────────────────────────────

const BOOKING_STATUS_MAP: Record<
  BookingStatus,
  { label: string; variant: BadgeProps['variant'] }
> = {
  [BookingStatus.PENDING]:     { label: 'Pending',     variant: 'warning' },
  [BookingStatus.ACCEPTED]:    { label: 'Accepted',    variant: 'success' },
  [BookingStatus.REJECTED]:    { label: 'Rejected',    variant: 'destructive' },
  [BookingStatus.IN_PROGRESS]: { label: 'In Progress', variant: 'default' },
  [BookingStatus.COMPLETED]:   { label: 'Completed',   variant: 'success' },
  [BookingStatus.CANCELLED]:   { label: 'Cancelled',   variant: 'destructive' },
}

// ── Payment Status ────────────────────────────────────────────

const PAYMENT_STATUS_MAP: Record<
  PaymentStatus,
  { label: string; variant: BadgeProps['variant'] }
> = {
  [PaymentStatus.PENDING]:  { label: 'Pending',  variant: 'warning' },
  [PaymentStatus.PAID]:     { label: 'Paid',     variant: 'success' },
  [PaymentStatus.FAILED]:   { label: 'Failed',   variant: 'destructive' },
  [PaymentStatus.REFUNDED]: { label: 'Refunded', variant: 'secondary' },
}

// ── Request Status ────────────────────────────────────────────

const REQUEST_STATUS_MAP: Record<
  RequestStatus,
  { label: string; variant: BadgeProps['variant'] }
> = {
  [RequestStatus.OPEN]:      { label: 'Open',      variant: 'default' },
  [RequestStatus.ASSIGNED]:  { label: 'Matched',   variant: 'success' },
  [RequestStatus.COMPLETED]: { label: 'Completed', variant: 'success' },
  [RequestStatus.CANCELLED]: { label: 'Cancelled', variant: 'destructive' },
}

// ── Availability Status ───────────────────────────────────────

const AVAILABILITY_STATUS_MAP: Record<
  AvailabilityStatus,
  { label: string; variant: BadgeProps['variant'] }
> = {
  [AvailabilityStatus.AVAILABLE]: { label: 'Available', variant: 'success' },
  [AvailabilityStatus.BUSY]:      { label: 'Busy',      variant: 'warning' },
  [AvailabilityStatus.OFFLINE]:   { label: 'Offline',   variant: 'secondary' },
}

// ── StatusBadge ───────────────────────────────────────────────

type AnyStatus = BookingStatus | PaymentStatus | RequestStatus | AvailabilityStatus

function resolveConfig(
  status: AnyStatus,
): { label: string; variant: BadgeProps['variant'] } {
  if (status in BOOKING_STATUS_MAP)
    return BOOKING_STATUS_MAP[status as BookingStatus]
  if (status in PAYMENT_STATUS_MAP)
    return PAYMENT_STATUS_MAP[status as PaymentStatus]
  if (status in REQUEST_STATUS_MAP)
    return REQUEST_STATUS_MAP[status as RequestStatus]
  if (status in AVAILABILITY_STATUS_MAP)
    return AVAILABILITY_STATUS_MAP[status as AvailabilityStatus]
  return { label: status, variant: 'secondary' }
}

interface StatusBadgeProps {
  status: AnyStatus
  className?: string
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const { label, variant } = resolveConfig(status)
  return (
    <Badge variant={variant} className={className}>
      {label}
    </Badge>
  )
}

// ── Named convenience exports ─────────────────────────────────

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const { label, variant } = BOOKING_STATUS_MAP[status]
  return <Badge variant={variant}>{label}</Badge>
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const { label, variant } = PAYMENT_STATUS_MAP[status]
  return <Badge variant={variant}>{label}</Badge>
}

export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  const { label, variant } = REQUEST_STATUS_MAP[status]
  return <Badge variant={variant}>{label}</Badge>
}

export function AvailabilityStatusBadge({ status }: { status: AvailabilityStatus }) {
  const { label, variant } = AVAILABILITY_STATUS_MAP[status]
  return <Badge variant={variant}>{label}</Badge>
}
