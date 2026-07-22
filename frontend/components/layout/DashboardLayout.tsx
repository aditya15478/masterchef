'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'
import { Navbar } from './Navbar'
import { Sidebar } from './Sidebar'

interface DashboardLayoutProps {
  children: React.ReactNode
  className?: string
}

export function DashboardLayout({ children, className }: DashboardLayoutProps) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = React.useState(false)
  const [sidebarExpanded, setSidebarExpanded] = React.useState(false)

  return (
    <div className="min-h-screen bg-background">
      <Navbar onMenuToggle={() => setMobileSidebarOpen(v => !v)} />
      <Sidebar
        mobileOpen={mobileSidebarOpen}
        onMobileClose={() => setMobileSidebarOpen(false)}
        onExpand={() => setSidebarExpanded(true)}
        onCollapse={() => setSidebarExpanded(false)}
      />

      <main
        className={cn(
          sidebarExpanded ? 'md:ml-[220px]' : 'md:ml-16',
          'transition-[margin-left] duration-[280ms] ease-[cubic-bezier(0.4,0,0.2,1)]',
          'mt-14 px-4 py-6 sm:px-6 lg:px-8',
          'min-h-[calc(100vh-3.5rem)]',
          className,
        )}
      >
        {children}
      </main>
    </div>
  )
}
