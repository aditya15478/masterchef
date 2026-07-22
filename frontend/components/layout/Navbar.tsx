'use client'

import * as React from 'react'
import Link from 'next/link'
import { ChefHat, Bell, Menu, Sun, Moon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/auth.store'
import { useNotificationStore } from '@/store/notification.store'
import { useThemeStore } from '@/store/theme.store'
import { useSocket } from '@/hooks/useSocket'
import { getNotifications, getUnreadCount } from '@/services/notification.service'
import { Button } from '@/components/ui/button'
import { NotificationPanel } from './NotificationPanel'

interface NavbarProps {
  onMenuToggle?: () => void
}

export function Navbar({ onMenuToggle }: NavbarProps) {
  const { user, isAuthenticated } = useAuthStore()
  const { unreadCount, setNotifications, setUnreadCount } = useNotificationStore()
  const { isDark, toggleTheme } = useThemeStore()
  const { onEvent } = useSocket()

  const [notifOpen, setNotifOpen] = React.useState(false)
  const [notifLoading, setNotifLoading] = React.useState(false)

  const loadNotifications = React.useCallback(async () => {
    setNotifLoading(true)
    try {
      const [list, count] = await Promise.all([
        getNotifications({ limit: 20 }),
        getUnreadCount(),
      ])
      setNotifications(list.data)
      setUnreadCount(count.data.count)
    } catch {
      // Non-fatal — bell just stays at its last known state
    } finally {
      setNotifLoading(false)
    }
  }, [setNotifications, setUnreadCount])

  // Load on auth + refresh the instant a real-time notification arrives —
  // this is what actually lands in the bell dropdown instead of a toast.
  React.useEffect(() => {
    if (!isAuthenticated || !user) return
    void loadNotifications()
    const unsubscribe = onEvent('notification:new', () => { void loadNotifications() })
    return unsubscribe
  }, [isAuthenticated, user, onEvent, loadNotifications])

  return (
    <header
      className={cn(
        'fixed top-0 inset-x-0 z-40 h-14 w-full',
        'border-b border-brand-border bg-card/80 backdrop-blur-md',
      )}
    >
      <div className="flex h-14 items-center justify-between px-4 sm:px-6">

        {/* ── Left: hamburger (mobile) + logo ── */}
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden rounded-xl"
            aria-label="Open menu"
            onClick={onMenuToggle}
          >
            <Menu className="h-5 w-5" />
          </Button>
          <Link
            href={isAuthenticated ? '/dashboard' : '/'}
            className="flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-primary-600 to-secondary-600 text-white shadow-sm">
              <ChefHat className="h-4 w-4" />
            </span>
            <span className="font-bold text-base tracking-tight text-foreground">
              Chef<span className="gradient-text">OnDemand</span>
            </span>
          </Link>
        </div>

        {/* ── Right: notification bell + dark-mode toggle ── */}
        <div className="flex items-center gap-1">
          {isAuthenticated && user ? (
            <>
              {/* Notification bell — opens an anchored dropdown, not a toast */}
              <div className="relative">
                <Button
                  variant="ghost"
                  size="icon"
                  className={cn(
                    'relative rounded-xl',
                    unreadCount > 0 && 'bg-primary/10 hover:bg-primary/15',
                  )}
                  aria-label="Notifications"
                  onClick={() => setNotifOpen((v) => !v)}
                >
                  <Bell className={cn('h-5 w-5', unreadCount > 0 ? 'text-primary' : '')} />
                  {unreadCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-0.5 text-[10px] font-bold text-white tabular-nums">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </Button>
                <NotificationPanel
                  open={notifOpen}
                  onClose={() => setNotifOpen(false)}
                  loading={notifLoading}
                />
              </div>

              {/* Dark / light mode toggle */}
              <Button
                variant="ghost"
                size="icon"
                className="rounded-xl"
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                onClick={toggleTheme}
                title={isDark ? 'Light mode' : 'Dark mode'}
              >
                {isDark
                  ? <Sun  className="h-5 w-5 text-amber-400" />
                  : <Moon className="h-5 w-5 text-muted-foreground" />
                }
              </Button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" asChild>
                <Link href="/login">Sign in</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/register">Get started</Link>
              </Button>
            </div>
          )}
        </div>

      </div>
    </header>
  )
}
