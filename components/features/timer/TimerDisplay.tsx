'use client'

/**
 * Large circular timer display for Pomodoro and Stopwatch modes.
 * The ring fills as time passes (Pomodoro) or elapses (Stopwatch).
 */

import { ProgressRing } from '@/components/features/shared/ProgressRing'
import { formatSeconds } from '@/lib/utils'
import {
  POMODORO_DEFAULT_WORK_MINUTES,
  POMODORO_DEFAULT_SHORT_BREAK_MINUTES,
  POMODORO_DEFAULT_LONG_BREAK_MINUTES,
} from '@/constants/timer'

interface TimerDisplayProps {
  mode: 'pomodoro' | 'stopwatch'
  phase: 'work' | 'short_break' | 'long_break' | 'idle'
  secondsRemaining: number
  pomodoroCount: number
}

const PHASE_TOTALS: Record<string, number> = {
  work: POMODORO_DEFAULT_WORK_MINUTES * 60,
  short_break: POMODORO_DEFAULT_SHORT_BREAK_MINUTES * 60,
  long_break: POMODORO_DEFAULT_LONG_BREAK_MINUTES * 60,
  idle: POMODORO_DEFAULT_WORK_MINUTES * 60,
}

const PHASE_LABELS: Record<string, string> = {
  work: 'Focus',
  short_break: 'Short Break',
  long_break: 'Long Break',
  idle: 'Ready',
}

export function TimerDisplay({
  mode,
  phase,
  secondsRemaining,
  pomodoroCount,
}: TimerDisplayProps) {
  const totalSeconds = mode === 'pomodoro' ? PHASE_TOTALS[phase] : secondsRemaining + 1
  const progress =
    mode === 'pomodoro'
      ? ((totalSeconds - secondsRemaining) / totalSeconds) * 100
      : 0

  const label = (
    <div className="text-center">
      <div className="text-4xl font-bold tabular-nums text-foreground">
        {formatSeconds(secondsRemaining)}
      </div>
      <div className="text-sm text-muted-foreground mt-1">{PHASE_LABELS[phase] ?? 'Ready'}</div>
      {mode === 'pomodoro' && pomodoroCount > 0 && (
        <div className="flex items-center justify-center gap-1 mt-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className={`h-1.5 w-1.5 rounded-full ${i < (pomodoroCount % 4) ? 'bg-primary' : 'bg-secondary'}`}
            />
          ))}
        </div>
      )}
    </div>
  )

  return (
    <div className="flex justify-center py-6">
      <ProgressRing
        value={progress}
        size={220}
        strokeWidth={12}
        label={label}
      />
    </div>
  )
}
