'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'
import { Navbar, MobileTabBar } from './Navbar'

interface DashboardLayoutProps {
  children: React.ReactNode
  className?: string
}

/**
 * App shell: sticky top navigation (desktop) + bottom tab bar (mobile).
 * The previous sidebar shell is kept in Sidebar.tsx / frontend_backup_original_ui.
 */
export function DashboardLayout({ children, className }: DashboardLayoutProps) {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main
        className={cn(
          'page-container pt-24 pb-28 md:pb-12',
          'min-h-screen',
          className,
        )}
      >
        {children}
      </main>
      <MobileTabBar />
    </div>
  )
}
