import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { isAxiosError } from 'axios'

/**
 * Merge Tailwind CSS class names with full conflict resolution.
 * Wraps clsx (conditional classes) + tailwind-merge (deduplication).
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}

/**
 * Format a number as Indian Rupees.
 */
export function formatINR(
  amount: number,
  options?: Intl.NumberFormatOptions,
): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
    ...options,
  }).format(amount)
}

/**
 * Truncate a string to a maximum length, appending an ellipsis if needed.
 */
export function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str
  return str.slice(0, maxLength - 1) + '…'
}

/**
 * Return initials from a full name (up to 2 characters).
 */
export function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

/**
 * Delay execution by a given number of milliseconds.
 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Type-safe object entries.
 */
export function typedEntries<T extends Record<string, unknown>>(
  obj: T,
): [keyof T, T[keyof T]][] {
  return Object.entries(obj) as [keyof T, T[keyof T]][]
}

/**
 * Extract a human-readable message from an API error.
 *
 * The backend's error envelope is `{ success: false, message, errors? }`
 * (see backend/src/utils/response.util.ts) — but axios throws BEFORE that
 * body is ever inspected, so a naive `err instanceof Error ? err.message : …`
 * only ever surfaces axios's own generic "Request failed with status code
 * 4xx" text. This reads the real backend message instead, preferring a
 * specific field-validation error (`errors[0].message`) over the often-generic
 * top-level `message` (e.g. "Validation failed").
 */
export function getErrorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (isAxiosError(err)) {
    const data = err.response?.data as { message?: string; errors?: { message?: string }[] } | undefined
    const fieldError = data?.errors?.[0]?.message
    if (fieldError) return fieldError
    if (data?.message) return data.message
    return err.message || fallback
  }
  if (err instanceof Error) return err.message
  return fallback
}

/**
 * Assert that a value is not null or undefined, narrowing the type.
 */
export function assertDefined<T>(
  value: T,
  label?: string,
): asserts value is NonNullable<T> {
  if (value === null || value === undefined) {
    throw new Error(`Expected defined value${label ? ` for "${label}"` : ''}, got ${String(value)}`)
  }
}
