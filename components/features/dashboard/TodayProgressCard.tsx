'use client'

/**
 * Today's progress card — circular ring, streak counter, and quick-start button.
 */

import { Flame, Play } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ProgressRing } from '@/components/features/shared/ProgressRing'
import { formatMinutes } from '@/lib/utils'

interface TodayProgressCardProps {
  minutesStudied: number
  dailyGoalMinutes: number
  currentStreak: number
}

export function TodayProgressCard({
  minutesStudied,
  dailyGoalMinutes,
  currentStreak,
}: TodayProgressCardProps) {
  const progress = dailyGoalMinutes > 0 ? (minutesStudied / dailyGoalMinutes) * 100 : 0

  return (
    <Card>
      <CardContent className="py-4">
        <div className="flex items-center gap-5">
          {/* Circular progress ring */}
          <ProgressRing
            value={progress}
            size={100}
            strokeWidth={9}
            label={
              <div className="text-center">
                <div className="text-sm font-bold tabular-nums text-foreground leading-tight">
                  {formatMinutes(minutesStudied)}
                </div>
                <div className="text-[10px] text-muted-foreground">of {formatMinutes(dailyGoalMinutes)}</div>
              </div>
            }
          />

          {/* Stats + CTA */}
          <div className="flex-1 space-y-3">
            {/* Streak */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 bg-orange-500/10 px-3 py-1.5 rounded-xl">
                <Flame className="h-4 w-4 text-orange-400" />
                <span className="text-sm font-bold tabular-nums text-orange-400">
                  {currentStreak}
                </span>
                <span className="text-xs text-orange-400/80">day streak</span>
              </div>
            </div>

            {/* Goal completion label */}
            <p className="text-xs text-muted-foreground">
              {minutesStudied >= dailyGoalMinutes
                ? 'Daily goal complete!'
                : `${formatMinutes(Math.max(0, dailyGoalMinutes - minutesStudied))} to go`}
            </p>

            {/* Start studying CTA */}
            <Button
              size="sm"
              className="gap-1.5"
              onClick={() => (window.location.href = '/timer')}
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Start Studying
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
