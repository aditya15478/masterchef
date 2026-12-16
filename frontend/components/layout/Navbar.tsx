'use client'

import * as React from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  ChefHat,
  Bell,
  Home,
  CalendarCheck,
  ClipboardList,
  MessageSquare,
  CreditCard,
  User,
  Settings,
  TrendingUp,
  Users,
  BarChart3,
  LogOut,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuthStore, useEffectiveRole, type UserRole } from '@/store/auth.store'
import { useNotificationStore } from '@/store/notification.store'
import { useSocket } from '@/hooks/useSocket'
import { getNotifications, getUnreadCount } from '@/services/notification.service'
import { Button } from '@/components/ui/button'
import { NotificationPanel } from './NotificationPanel'

// ── Role-based navigation ──────────────────────────────────────

export interface NavItem {
  label: string
  href: string
  icon: LucideIcon
}

const USER_NAV: NavItem[] = [
  { label: 'Home', href: '/dashboard', icon: Home },
  { label: 'Bookings', href: '/bookings', icon: CalendarCheck },
  { label: 'Chat', href: '/chat', icon: MessageSquare },
  { label: 'Payments', href: '/payments', icon: CreditCard },
  { label: 'Profile', href: '/profile', icon: User },
]

const CHEF_NAV: NavItem[] = [
  { label: 'Home', href: '/dashboard', icon: Home },
  { label: 'Bookings', href: '/bookings', icon: CalendarCheck },
  { label: 'Requests', href: '/requests', icon: ClipboardList },
  { label: 'Earnings', href: '/payments', icon: TrendingUp },
  { label: 'Chat', href: '/chat', icon: MessageSquare },
  { label: 'Profile', href: '/profile', icon: User },
]

const ADMIN_NAV: NavItem[] = [
  { label: 'Dashboard', href: '/admin', icon: Home },
  { label: 'Users', href: '/admin/users', icon: Users },
  { label: 'Chefs', href: '/admin/chefs', icon: ChefHat },
  { label: 'Bookings', href: '/admin/bookings', icon: CalendarCheck },
  { label: 'Payments', href: '/admin/payments', icon: CreditCard },
  { label: 'Analytics', href: '/admin/analytics', icon: BarChart3 },
]

export function getNavItems(role: UserRole | undefined): NavItem[] {
  if (role === 'ADMIN') return ADMIN_NAV
  if (role === 'CHEF') return CHEF_NAV
  return USER_NAV
}

function isActivePath(pathname: string, href: string) {
  if (href === '/admin' || href === '/dashboard') return pathname === href
  return pathname === href || pathname.startsWith(`${href}/`)
}

function getInitials(name: string) {
  return name.split(' ').slice(0, 2).map((p) => p[0]).join('').toUpperCase()
}

// ══════════════════════════════════════════════════════════════
// Top navigation bar
// ══════════════════════════════════════════════════════════════

export function Navbar() {
  const { user, isAuthenticated, clearAuth, setAdminView } = useAuthStore()
  const effectiveRole = useEffectiveRole()
  const { unreadCount, setNotifications, setUnreadCount } = useNotificationStore()
  const { onEvent } = useSocket()
  const pathname = usePathname()
  const router = useRouter()

  const [notifOpen, setNotifOpen] = React.useState(false)
  const [notifLoading, setNotifLoading] = React.useState(false)
  const [menuOpen, setMenuOpen] = React.useState(false)
  const menuRef = React.useRef<HTMLDivElement>(null)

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

  React.useEffect(() => {
    if (!isAuthenticated || !user) return
    void loadNotifications()
    const unsubscribe = onEvent('notification:new', () => { void loadNotifications() })
    return unsubscribe
  }, [isAuthenticated, user, onEvent, loadNotifications])

  // Close the profile menu on outside click / route change
  React.useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])
  React.useEffect(() => { setMenuOpen(false) }, [pathname])

  function handleSignOut() {
    clearAuth()
    router.replace('/login')
  }

  function handleSwitchView(view: UserRole) {
    setAdminView(view)
    setMenuOpen(false)
    if (view === 'ADMIN') {
      router.push('/admin')
    } else {
      router.push('/dashboard')
    }
  }

  const navItems = getNavItems(effectiveRole ?? user?.role)

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-border/80 bg-card/90 backdrop-blur-xl">
      <div className="page-container flex h-16 items-center justify-between gap-4">
        {/* ── Logo ── */}
        <Link
          href={isAuthenticated ? (effectiveRole === 'ADMIN' ? '/admin' : '/dashboard') : '/'}
          className="flex shrink-0 items-center gap-2.5 rounded-lg"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white shadow-glow">
            <ChefHat className="h-[18px] w-[18px]" />
          </span>
          <span className="font-display text-base font-extrabold tracking-tight text-foreground sm:text-lg">
            Chef<span className="text-primary">OnDemand</span>
          </span>
        </Link>

        {/* ── Desktop nav (pill tabs) ── */}
        {isAuthenticated && user && (
          <nav className="hidden items-center gap-1 rounded-full border border-border/70 bg-muted/60 p-1 md:flex" aria-label="Main">
            {navItems.map((item) => {
              const active = isActivePath(pathname, item.href)
              const Icon = item.icon
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-all',
                    active
                      ? 'bg-card text-primary shadow-card'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              )
            })}
          </nav>
        )}

        {/* ── Right cluster ── */}
        <div className="flex items-center gap-2">
          {isAuthenticated && user && user.role === 'ADMIN' && (
            <div
              role="group"
              aria-label="Super Admin view switcher"
              className="hidden items-center gap-0.5 rounded-full border border-primary/25 bg-primary-50/70 p-0.5 lg:flex"
            >
              {(['ADMIN', 'USER', 'CHEF'] as const).map((view) => {
                const active = effectiveRole === view
                return (
                  <button
                    key={view}
                    type="button"
                    onClick={() => handleSwitchView(view)}
                    className={cn(
                      'rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all',
                      active
                        ? 'bg-primary text-white shadow-sm'
                        : 'text-primary-800 hover:bg-white/80',
                    )}
                  >
                    {view === 'ADMIN' ? 'Admin' : view === 'USER' ? 'User' : 'Chef'}
                  </button>
                )
              })}
            </div>
          )}
          {isAuthenticated && user ? (
            <>
              <div className="relative">
                <Button
                  variant="ghost"
                  size="icon"
                  className={cn('relative', unreadCount > 0 && 'bg-primary-50 text-primary')}
                  aria-label="Notifications"
                  onClick={() => setNotifOpen((v) => !v)}
                >
                  <Bell className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold tabular-nums text-white ring-2 ring-white">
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

              {/* Profile menu */}
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setMenuOpen((v) => !v)}
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  className="flex items-center gap-2 rounded-full border border-border bg-card py-1 pl-1 pr-3 transition-colors hover:border-primary/40"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-100 text-xs font-bold text-primary-800">
                    {getInitials(user.name)}
                  </span>
                  <span className="hidden max-w-[110px] truncate text-sm font-medium sm:block">
                    {user.name.split(' ')[0]}
                  </span>
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-60 origin-top-right animate-scale-in overflow-hidden rounded-2xl border border-border bg-card shadow-card-xl"
                  >
                    <div className="border-b border-border/70 bg-primary-50/70 px-4 py-3">
                      <p className="truncate text-sm font-semibold">{user.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                      <span className="mt-1.5 inline-block rounded-full bg-card px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
                        {user.role === 'ADMIN' ? `SUPER ADMIN (${effectiveRole})` : user.role}
                      </span>
                    </div>
                    {user.role === 'ADMIN' && (
                      <div className="border-b border-border/70 px-3 py-2">
                        <p className="mb-1.5 px-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Switch View
                        </p>
                        <div className="grid grid-cols-3 gap-1">
                          {(['ADMIN', 'USER', 'CHEF'] as const).map((view) => {
                            const active = effectiveRole === view
                            return (
                              <button
                                key={view}
                                type="button"
                                onClick={() => handleSwitchView(view)}
                                className={cn(
                                  'rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors',
                                  active
                                    ? 'bg-primary text-white'
                                    : 'bg-muted text-muted-foreground hover:text-foreground',
                                )}
                              >
                                {view === 'ADMIN' ? 'Admin' : view === 'USER' ? 'User' : 'Chef'}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    )}
                    <div className="p-1.5">
                      <Link href="/profile" role="menuitem" className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm hover:bg-primary-50">
                        <User className="h-4 w-4 text-muted-foreground" /> Profile
                      </Link>
                      <Link href="/settings" role="menuitem" className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm hover:bg-primary-50">
                        <Settings className="h-4 w-4 text-muted-foreground" /> Settings
                      </Link>
                      <button
                        role="menuitem"
                        onClick={handleSignOut}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                      >
                        <LogOut className="h-4 w-4" /> Sign out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-1.5 sm:gap-2">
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

// ══════════════════════════════════════════════════════════════
// Mobile bottom tab bar
// ══════════════════════════════════════════════════════════════

export function MobileTabBar() {
  const { user, isAuthenticated } = useAuthStore()
  const effectiveRole = useEffectiveRole()
  const pathname = usePathname()
  if (!isAuthenticated || !user) return null

  const items = getNavItems(effectiveRole ?? user.role).slice(0, 6)
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border/80 bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
    >
      <ul className="mx-auto flex max-w-lg items-stretch justify-around px-1">
        {items.map((item) => {
          const active = isActivePath(pathname, item.href)
          const Icon = item.icon
          return (
            <li key={item.href} className="min-w-0 flex-1">
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex flex-col items-center gap-0.5 px-0.5 py-2 text-[10px] font-medium transition-colors sm:text-[11px]',
                  active ? 'text-primary' : 'text-muted-foreground',
                )}
              >
                <span className={cn('flex h-7 w-10 items-center justify-center rounded-full transition-colors sm:w-12', active && 'bg-primary-100')}>
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span className="truncate max-w-full">{item.label}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
