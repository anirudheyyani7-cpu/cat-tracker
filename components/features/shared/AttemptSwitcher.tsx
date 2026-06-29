'use client'

/**
 * Toggle between CAT 2026 and CAT 2027 attempts.
 * Displayed at the top of the dashboard. All data views update when switched.
 */

import { useAttempt } from '@/hooks/useAttempt'
import { cn } from '@/lib/utils'

export function AttemptSwitcher() {
  const { attempts, activeAttempt, setActiveAttempt } = useAttempt()

  if (attempts.length <= 1) return null

  return (
    <div className="flex items-center gap-1 bg-secondary rounded-xl p-1" role="tablist" aria-label="CAT attempt selector">
      {attempts.map((attempt) => {
        const label = attempt.label === 'nov_2026' ? 'CAT 2026' : 'CAT 2027'
        const isActive = activeAttempt?.id === attempt.id

        return (
          <button
            key={attempt.id}
            role="tab"
            aria-selected={isActive}
            onClick={() => setActiveAttempt(attempt)}
            className={cn(
              'flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200',
              isActive
                ? 'bg-background text-primary shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {label}
          </button>
        )
      })}
    </div>
  )
}
