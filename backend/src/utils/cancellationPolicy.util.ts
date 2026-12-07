import { roundCurrency } from '@utils/money.util';

/**
 * Cancellation policy — works like flight / hotel bookings: cancel early and
 * it is free, the longer you wait after the chef accepted, the more it costs.
 *
 * Time is measured in hours since the booking was ACCEPTED.
 * The same schedule applies to the customer (fee deducted from the refund)
 * and to the chef (penalty debited from their wallet).
 *
 * To change the policy, edit CANCELLATION_TIERS only.
 */
export const FREE_CANCELLATION_HOURS = 12;

export interface CancellationTier {
  /** Tier applies while hoursSinceAccepted < upToHours */
  upToHours: number;
  /** Fee as a percentage of the agreed price */
  percent: number;
  label: string;
}

export const CANCELLATION_TIERS: CancellationTier[] = [
  { upToHours: FREE_CANCELLATION_HOURS, percent: 0, label: 'Free cancellation' },
  { upToHours: 20, percent: 1.5, label: '12–20 hours after booking' },
  { upToHours: 25, percent: 5, label: '20–25 hours after booking' },
  { upToHours: 48, percent: 10, label: '25–48 hours after booking' },
  { upToHours: Infinity, percent: 15, label: 'More than 48 hours after booking' },
];

export interface CancellationQuote {
  hoursSinceAccepted: number;
  /** Hours left in the free-cancellation window (0 once it has passed). */
  freeHoursRemaining: number;
  isFree: boolean;
  feePercent: number;
  tierLabel: string;
  agreedPrice: number;
  /** Amount charged for cancelling (kept from the customer / debited from the chef). */
  fee: number;
}

export function getCancellationQuote(
  agreedPrice: number,
  acceptedAt: Date,
  now: Date = new Date(),
): CancellationQuote {
  const hours = Math.max(0, (now.getTime() - acceptedAt.getTime()) / 3_600_000);
  const tier =
    CANCELLATION_TIERS.find((t) => hours < t.upToHours) ??
    CANCELLATION_TIERS[CANCELLATION_TIERS.length - 1]!;
  const fee = roundCurrency((agreedPrice * tier.percent) / 100);

  return {
    hoursSinceAccepted: Math.round(hours * 10) / 10,
    freeHoursRemaining: Math.max(0, Math.round((FREE_CANCELLATION_HOURS - hours) * 10) / 10),
    isFree: tier.percent === 0,
    feePercent: tier.percent,
    tierLabel: tier.label,
    agreedPrice,
    fee,
  };
}
