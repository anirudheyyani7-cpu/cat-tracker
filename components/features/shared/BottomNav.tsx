'use client'

/**
 * Bottom navigation bar for mobile.
 * On desktop (1024px+) this is hidden in favor of the sidebar.
 * Active tab gets primary color; inactive tabs get muted color.
 */

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Timer, BookOpen, BarChart3, Menu } from 'lucide-react'
import { cn } from '@/lib/utils'

const PRIMARY_TABS = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/timer', icon: Timer, label: 'Timer' },
  { href: '/syllabus', icon: BookOpen, label: 'Syllabus' },
  { href: '/mocks', icon: BarChart3, label: 'Mocks' },
  { href: '/settings', icon: Menu, label: 'More' },
] as const

export function BottomNav() {
  const pathname = usePathname()

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 lg:hidden"
      aria-label="Primary navigation"
    >
      {/* Backdrop blur surface */}
      <div className="border-t border-border bg-card/90 backdrop-blur-xl pb-safe">
        <div className="flex items-center justify-around px-2 py-2">
          {PRIMARY_TABS.map(({ href, icon: Icon, label }) => {
            const isActive =
              href === '/dashboard'
                ? pathname === '/dashboard'
                : pathname.startsWith(href)

            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  'flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-colors duration-200 min-w-[56px]',
                  isActive
                    ? 'text-primary'
                    : 'text-muted-foreground hover:text-foreground',
                )}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon className={cn('h-5 w-5', isActive && 'fill-primary/20')} strokeWidth={isActive ? 2.5 : 1.75} />
                <span className="text-[10px] font-medium">{label}</span>
              </Link>
            )
          })}
        </div>
      </div>
    </nav>
  )
}
