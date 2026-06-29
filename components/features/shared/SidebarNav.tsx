'use client'

/**
 * Desktop sidebar navigation (1024px+).
 * Hidden on mobile — BottomNav is used there.
 */

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Timer,
  BookOpen,
  BarChart3,
  LineChart,
  CalendarDays,
  Users,
  Settings,
  TrendingUp,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/timer', icon: Timer, label: 'Study Timer' },
  { href: '/syllabus', icon: BookOpen, label: 'Syllabus' },
  { href: '/mocks', icon: BarChart3, label: 'Mock Tests' },
  { href: '/mocks/trends', icon: TrendingUp, label: 'Mock Trends' },
  { href: '/analytics', icon: LineChart, label: 'Analytics' },
  { href: '/plan', icon: CalendarDays, label: 'Study Plan' },
  { href: '/group', icon: Users, label: 'Study Group' },
  { href: '/settings', icon: Settings, label: 'Settings' },
] as const

export function SidebarNav() {
  const pathname = usePathname()

  return (
    <aside className="hidden lg:flex flex-col fixed left-0 top-0 bottom-0 w-60 border-r border-border bg-card z-40">
      {/* Logo */}
      <div className="flex items-center gap-2 px-6 py-5 border-b border-border">
        <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
          <Target className="h-4 w-4 text-white" />
        </div>
        <span className="font-bold text-lg text-foreground">CATalyse</span>
      </div>

      {/* Nav items */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        {NAV_ITEMS.map(({ href, icon: Icon, label }) => {
          const isActive =
            href === '/dashboard'
              ? pathname === '/dashboard'
              : pathname.startsWith(href)

          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150',
                isActive
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
              )}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon className="h-4 w-4 shrink-0" strokeWidth={isActive ? 2.5 : 1.75} />
              {label}
            </Link>
          )
        })}
      </nav>
    </aside>
  )
}

// Import Target here to avoid circular imports
import { Target } from 'lucide-react'
