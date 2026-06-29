'use client'

/**
 * Calculates the user's current and longest study streak from daily_logs.
 * A streak day requires at least STREAK_MINIMUM_MINUTES of study logged.
 */

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { STREAK_MINIMUM_MINUTES } from '@/constants/timer'
import type { DailyLog } from '@/types'

interface StreakStats {
  current_streak: number
  longest_streak: number
  total_study_days: number
  total_hours: number
  is_loading: boolean
}

export function useStudyStreak(userId: string | undefined) {
  const [stats, setStats] = useState<StreakStats>({
    current_streak: 0,
    longest_streak: 0,
    total_study_days: 0,
    total_hours: 0,
    is_loading: true,
  })

  useEffect(() => {
    if (!userId) return

    async function fetchStreak() {
      const supabase = createClient()
      const { data: logs, error } = await supabase
        .from('daily_logs')
        .select('log_date, total_minutes_studied')
        .eq('user_id', userId)
        .gte('total_minutes_studied', STREAK_MINIMUM_MINUTES)
        .order('log_date', { ascending: false })

      if (error || !logs) {
        setStats((prev) => ({ ...prev, is_loading: false }))
        return
      }

      const dateSet = new Set(logs.map((l: { log_date: string }) => l.log_date))
      const today = new Date().toISOString().split('T')[0]

      let current = 0
      let longest = 0
      let streak = 0
      const cursor = new Date(today)

      // Walk backwards from today, counting consecutive days
      while (true) {
        const dateStr = cursor.toISOString().split('T')[0]
        if (dateSet.has(dateStr)) {
          streak++
          longest = Math.max(longest, streak)
          if (dateStr >= today) current = streak
        } else {
          if (cursor.toISOString().split('T')[0] === today) {
            // Today has no log yet — streak continues from yesterday
          } else {
            break
          }
        }
        cursor.setDate(cursor.getDate() - 1)
        // Safety: don't iterate more than 2 years back
        if (streak > 730) break
      }

      // Recalculate current streak properly
      let currentStreak = 0
      const checkDate = new Date(today)
      for (let i = 0; i < 730; i++) {
        const ds = checkDate.toISOString().split('T')[0]
        if (dateSet.has(ds)) {
          currentStreak++
          checkDate.setDate(checkDate.getDate() - 1)
        } else if (i === 0) {
          // Today not logged — check yesterday
          checkDate.setDate(checkDate.getDate() - 1)
          continue
        } else {
          break
        }
      }

      const totalMinutes = (logs as { total_minutes_studied: number }[]).reduce((s, l) => s + l.total_minutes_studied, 0)

      setStats({
        current_streak: currentStreak,
        longest_streak: longest,
        total_study_days: logs.length,
        total_hours: Math.round(totalMinutes / 60),
        is_loading: false,
      })
    }

    fetchStreak()
  }, [userId])

  return stats
}
