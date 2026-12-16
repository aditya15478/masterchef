'use client'

import * as React from 'react'
import {
  Bell,
  CalendarClock,
  CheckCircle2,
  XCircle,
  CircleDollarSign,
  MessageSquare,
  Star,
  Info,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useNotificationStore } from '@/store/notification.store'
import { markAsRead, markAllAsRead } from '@/services/notification.service'
import { NotificationType } from '@/types'
import type { Notification } from '@/types'

// ── Helpers ───────────────────────────────────────────────────

const TYPE_ICON: Record<NotificationType, React.ElementType> = {
  [NotificationType.BOOKING_REQUEST]:   CalendarClock,
  [NotificationType.BOOKING_ACCEPTED]:  CheckCircle2,
  [NotificationType.BOOKING_REJECTED]:  XCircle,
  [NotificationType.BOOKING_COMPLETED]: CheckCircle2,
  [NotificationType.BOOKING_CANCELLED]: XCircle,
  [NotificationType.PAYMENT_RECEIVED]:  CircleDollarSign,
  [NotificationType.PAYMENT_FAILED]:    CircleDollarSign,
  [NotificationType.NEW_MESSAGE]:       MessageSquare,
  [NotificationType.NEW_REVIEW]:        Star,
  [NotificationType.SYSTEM]:            Info,
}

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1) return 'Just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

// ── Props ─────────────────────────────────────────────────────

interface NotificationPanelProps {
  open: boolean
  onClose: () => void
  loading?: boolean
}

// ── NotificationPanel ─────────────────────────────────────────
//
// Anchored dropdown below the bell icon — NOT a toast. Real-time events
// land here (via the notification store) instead of popping up as a
// bottom-corner toast.

export function NotificationPanel({ open, onClose, loading }: NotificationPanelProps) {
  const panelRef = React.useRef<HTMLDivElement>(null)
  const { notifications, unreadCount, markRead, markAllRead } = useNotificationStore()

  // Close on outside click / Escape
  React.useEffect(() => {
    if (!open) return

    function handlePointer(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) onClose()
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }

    document.addEventListener('mousedown', handlePointer)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handlePointer)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open, onClose])

  if (!open) return null

  async function handleItemClick(n: Notification) {
    if (n.isRead) return
    markRead(n.id)
    try { await markAsRead(n.id) } catch { /* non-fatal — UI already updated */ }
  }

  async function handleMarkAllRead() {
    markAllRead()
    try { await markAllAsRead() } catch { /* non-fatal — UI already updated */ }
  }

  return (
    <div
      ref={panelRef}
      className="fixed inset-x-3 top-[4.25rem] z-50 overflow-hidden rounded-2xl border border-border bg-card shadow-card-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[340px]"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-border bg-muted/50">
        <span className="font-display text-sm font-bold text-foreground">Notifications</span>
        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            className="rounded-full px-2 py-0.5 text-xs font-semibold text-primary hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Mark all read
          </button>
        )}
      </div>

      {/* List */}
      <div className="max-h-[380px] overflow-y-auto">
        {loading ? (
          <div className="flex flex-col divide-y divide-border">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-start gap-3 px-4 py-3">
                <div className="h-8 w-8 shrink-0 rounded-full bg-muted animate-pulse" />
                <div className="flex-1 flex flex-col gap-1.5">
                  <div className="h-3.5 w-3/4 rounded bg-muted animate-pulse" />
                  <div className="h-3 w-1/3 rounded bg-muted animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center px-4">
            <span className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-primary-100"><Bell className="h-6 w-6 text-primary-700" aria-hidden="true" /></span>
            <p className="text-sm font-medium text-foreground">No notifications yet</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              We'll let you know when something needs your attention.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {notifications.map((n) => {
              const Icon = TYPE_ICON[n.type] ?? Info
              return (
                <li key={n.id}>
                  <button
                    onClick={() => handleItemClick(n)}
                    className={cn(
                      'flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-primary-50/70 focus-visible:outline-none focus-visible:bg-primary-50',
                      !n.isRead && 'bg-primary-50/60',
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                        !n.isRead ? 'bg-primary-100' : 'bg-muted',
                      )}
                    >
                      <Icon className={cn('h-4 w-4', !n.isRead ? 'text-primary-700' : 'text-muted-foreground')} />
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className={cn('text-sm leading-snug', !n.isRead ? 'font-semibold text-foreground' : 'text-foreground')}>
                        {n.message}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">{relativeTime(n.createdAt)}</p>
                    </div>
                    {!n.isRead && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
