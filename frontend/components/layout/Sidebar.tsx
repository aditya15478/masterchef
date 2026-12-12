'use client'

import * as React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Home,
  CalendarCheck,
  ClipboardList,
  MessageSquare,
  CreditCard,
  User,
  Settings,
  TrendingUp,
  Users,
  ChefHat,
  BarChart3,
  X,
  LogOut,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuthStore, useEffectiveRole } from '@/store/auth.store'
import { useRouter } from 'next/navigation'
import type { UserRole } from '@/store/auth.store'

// ── Types ──────────────────────────────────────────────────────

interface NavItem {
  label: string
  href: string
  icon: LucideIcon
}

// ── Role-based nav maps ────────────────────────────────────────
// "Dashboard" + "Book a Chef" merged into single "Home" for USER
// "Dashboard" renamed to "Home" for CHEF

const USER_NAV: NavItem[] = [
  { label: 'Home',         href: '/dashboard', icon: Home },
  { label: 'My Bookings',  href: '/bookings',  icon: CalendarCheck },
  { label: 'Chat',         href: '/chat',       icon: MessageSquare },
  { label: 'Payments',     href: '/payments',   icon: CreditCard },
  { label: 'Profile',      href: '/profile',    icon: User },
  { label: 'Settings',     href: '/settings',   icon: Settings },
]

const CHEF_NAV: NavItem[] = [
  { label: 'Home',           href: '/dashboard', icon: Home },
  { label: 'Bookings',       href: '/bookings',  icon: CalendarCheck },
  { label: 'Open Requests',  href: '/requests',  icon: ClipboardList },
  { label: 'Earnings',       href: '/payments',  icon: TrendingUp },
  { label: 'Chat',           href: '/chat',       icon: MessageSquare },
  { label: 'Profile',        href: '/profile',    icon: User },
  { label: 'Settings',       href: '/settings',   icon: Settings },
]

const ADMIN_NAV: NavItem[] = [
  { label: 'Dashboard', href: '/admin',           icon: Home },
  { label: 'Users',     href: '/admin/users',     icon: Users },
  { label: 'Chefs',     href: '/admin/chefs',     icon: ChefHat },
  { label: 'Bookings',  href: '/admin/bookings',  icon: CalendarCheck },
  { label: 'Payments',  href: '/admin/payments',  icon: CreditCard },
  { label: 'Analytics', href: '/admin/analytics', icon: BarChart3 },
]

function getNavItems(role: UserRole | undefined): NavItem[] {
  if (role === 'ADMIN') return ADMIN_NAV
  if (role === 'CHEF') return CHEF_NAV
  return USER_NAV
}

function getInitials(name: string) {
  return name.split(' ').slice(0, 2).map((p) => p[0]).join('').toUpperCase()
}

// ══════════════════════════════════════════════════════════════
// Sidebar
// ══════════════════════════════════════════════════════════════

interface SidebarProps {
  mobileOpen?: boolean
  onMobileClose?: () => void
  onExpand?: () => void
  onCollapse?: () => void
}

export function Sidebar({ mobileOpen, onMobileClose, onExpand, onCollapse }: SidebarProps) {
  const { user, clearAuth } = useAuthStore()
  const effectiveRole = useEffectiveRole()
  const router = useRouter()
  const pathname = usePathname()

  function handleSignOut() {
    clearAuth()
    onMobileClose?.()
    router.replace('/login')
  }

  const navItems = getNavItems(effectiveRole ?? user?.role)
  const initials = user ? getInitials(user.name) : '?'

  // ── Shared nav item renderer ──────────────────────────────
  function NavLink({ item, showLabel, closeFn }: {
    item: NavItem
    showLabel: boolean | 'group-hover'
    closeFn?: () => void
  }) {
    const isActive =
      pathname === item.href ||
      (item.href !== '/' && pathname.startsWith(item.href))
    const Icon = item.icon

    return (
      <Link
        href={item.href}
        aria-current={isActive ? 'page' : undefined}
        title={item.label}
        onClick={closeFn}
        className={cn(
          'flex items-center gap-3 rounded-xl py-[9px] px-[9px]',
          'transition-colors duration-100',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1',
          isActive
            ? 'bg-primary/10 text-primary'
            : 'text-muted-foreground hover:bg-brand-surface hover:text-foreground',
        )}
      >
        <span className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-lg">
          <Icon
            className={cn('h-[17px] w-[17px] shrink-0', isActive ? 'text-primary' : 'text-current')}
            strokeWidth={isActive ? 2.2 : 1.8}
          />
        </span>

        {showLabel === 'group-hover' ? (
          <span
            className={cn(
              'whitespace-nowrap text-[13px] font-medium leading-none',
              'opacity-0 group-hover:opacity-100',
              'transition-opacity duration-[180ms] delay-[80ms]',
            )}
          >
            {item.label}
          </span>
        ) : showLabel ? (
          <span className="whitespace-nowrap text-[13px] font-medium leading-none">
            {item.label}
          </span>
        ) : null}

        {/* Active dot — visible only in desktop collapsed state */}
        {isActive && showLabel === 'group-hover' && (
          <span
            className={cn(
              'ml-auto h-1.5 w-1.5 rounded-full bg-primary shrink-0',
              'opacity-100 group-hover:opacity-0 transition-opacity duration-150',
            )}
          />
        )}
      </Link>
    )
  }

  // ── User profile strip ──────────────────────────────────────
  function UserStrip({ showDetails }: { showDetails: boolean | 'group-hover' }) {
    if (!user) return null
    return (
      <div className="flex flex-col gap-[3px]">
        <div
          className={cn(
            'flex items-center gap-3 rounded-xl px-[9px] py-[9px]',
            'hover:bg-brand-surface transition-colors cursor-default',
          )}
        >
          <span
            className={cn(
              'flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full',
              'bg-primary/10 text-primary text-[11px] font-bold',
              'ring-2 ring-primary/20',
            )}
          >
            {initials}
          </span>
          {showDetails === 'group-hover' ? (
            <div
              className={cn(
                'min-w-0 overflow-hidden',
                'opacity-0 group-hover:opacity-100 transition-opacity duration-[180ms] delay-[80ms]',
              )}
            >
              <p className="truncate whitespace-nowrap text-[13px] font-semibold text-foreground leading-tight">
                {user.name}
              </p>
              <p className="truncate whitespace-nowrap text-[11px] text-muted-foreground mt-0.5">
                {user.email}
              </p>
            </div>
          ) : showDetails ? (
            <div className="min-w-0 overflow-hidden">
              <p className="truncate whitespace-nowrap text-[13px] font-semibold text-foreground leading-tight">
                {user.name}
              </p>
              <p className="truncate whitespace-nowrap text-[11px] text-muted-foreground mt-0.5">
                {user.email}
              </p>
            </div>
          ) : null}
        </div>

        {/* Sign out — always present; label hidden in desktop collapsed state */}
        <button
          onClick={handleSignOut}
          title="Sign out"
          className={cn(
            'flex items-center gap-3 rounded-xl px-[9px] py-[9px]',
            'text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors',
          )}
        >
          <span className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-lg">
            <LogOut className="h-[17px] w-[17px]" strokeWidth={1.8} />
          </span>
          {showDetails === 'group-hover' ? (
            <span
              className={cn(
                'whitespace-nowrap text-[13px] font-medium leading-none',
                'opacity-0 group-hover:opacity-100 transition-opacity duration-[180ms] delay-[80ms]',
              )}
            >
              Sign out
            </span>
          ) : showDetails ? (
            <span className="whitespace-nowrap text-[13px] font-medium leading-none">
              Sign out
            </span>
          ) : null}
        </button>
      </div>
    )
  }

  return (
    <>
      {/* ════════════════════════════════════════════════════════
          MOBILE DRAWER (below md)
          — solid white/dark background so items are clearly visible
          — strong backdrop-blur on the overlay behind it
          ════════════════════════════════════════════════════════ */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          {/* Backdrop: blurs the dashboard content behind */}
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-md"
            onClick={onMobileClose}
          />

          {/* Drawer panel — solid white in light mode, solid dark in dark mode */}
          <nav className="absolute left-0 top-0 h-full w-[272px] bg-card border-r border-brand-border flex flex-col overflow-y-auto shadow-2xl">

            {/* Drawer header with close button */}
            <div className="flex h-14 items-center justify-between px-4 shrink-0">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-primary-600 to-secondary-600 text-white shadow-sm">
                  <ChefHat className="h-4 w-4" />
                </span>
                <span className="font-bold text-base tracking-tight text-foreground">
                  Chef<span className="gradient-text">OnDemand</span>
                </span>
              </div>
              <button
                onClick={onMobileClose}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-brand-surface hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                aria-label="Close menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mx-3 h-px bg-brand-border shrink-0" />

            {/* Nav items */}
            <div className="flex-1 overflow-y-auto py-3 px-3">
              <ul className="flex flex-col gap-[3px]">
                {navItems.map((item) => (
                  <li key={item.href}>
                    <NavLink item={item} showLabel closeFn={onMobileClose} />
                  </li>
                ))}
              </ul>
            </div>

            <div className="mx-3 h-px bg-brand-border shrink-0" />

            {/* User strip */}
            <div className="p-3 shrink-0">
              <UserStrip showDetails />
            </div>
          </nav>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════
          DESKTOP SIDEBAR (md+)
          — icons-only when collapsed, hover to expand
          — NO role header at the top
          ════════════════════════════════════════════════════════ */}
      <aside
        onMouseEnter={onExpand}
        onMouseLeave={onCollapse}
        className={cn(
          'group',
          'fixed left-0 top-14 z-30',
          'h-[calc(100vh-3.5rem)]',
          'w-16 hover:w-[220px]',
          'transition-[width] duration-[280ms] ease-[cubic-bezier(0.4,0,0.2,1)]',
          'flex flex-col overflow-hidden',
          'border-r border-brand-border bg-card',
          '[box-shadow:1px_0_0_0_hsl(var(--border)),4px_0_16px_-4px_rgba(0,0,0,0.06)]',
          'hidden md:flex',
        )}
      >
        {/* Nav items — start immediately from the top (no role header) */}
        <nav className="flex-1 overflow-y-auto overflow-x-hidden py-3 px-[10px]">
          <ul className="flex flex-col gap-[3px]">
            {navItems.map((item) => (
              <li key={item.href}>
                <NavLink item={item} showLabel="group-hover" />
              </li>
            ))}
          </ul>
        </nav>

        <div className="mx-3 h-px bg-brand-border shrink-0" />

        {/* User strip at bottom */}
        <div className="p-[10px] shrink-0">
          <UserStrip showDetails="group-hover" />
        </div>
      </aside>
    </>
  )
}
