'use client'

/**
 * Countdown card showing days remaining until the CAT exam.
 * Color shifts from green → amber → orange → red as exam day approaches.
 */

import { CalendarDays } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { daysUntil, formatCountdown } from '@/lib/utils'
import { cn } from '@/lib/utils'

interface CountdownCardProps {
  examDate: string
  attemptLabel: string
}

function getCountdownColor(days: number): string {
  if (days > 90) return 'text-success'
  if (days > 60) return 'text-yellow-400'
  if (days > 30) return 'text-warning'
  return 'text-danger'
}

export function CountdownCard({ examDate, attemptLabel }: CountdownCardProps) {
  const days = daysUntil(examDate)
  const colorClass = getCountdownColor(days)

  return (
    <Card>
      <CardContent className="flex items-center gap-4 py-4">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary shrink-0">
          <CalendarDays className="h-5 w-5 text-muted-foreground" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">
            {attemptLabel}
          </p>
          <p className={cn('text-lg font-bold tabular-nums', colorClass)}>
            {formatCountdown(days)}
          </p>
          <p className="text-xs text-muted-foreground">remaining</p>
        </div>
        <div className="text-right shrink-0">
          <span className={cn('text-3xl font-bold tabular-nums', colorClass)}>{days}</span>
          <p className="text-xs text-muted-foreground">days</p>
        </div>
      </CardContent>
    </Card>
  )
}
