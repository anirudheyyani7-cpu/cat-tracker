'use client'

/**
 * Study Analytics — heatmap calendar, time distribution charts, streak stats.
 */

import { useEffect, useState } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
  Cell,
  PieChart,
  Pie,
  Legend,
} from 'recharts'
import { Flame, CalendarDays, Clock, BookOpen } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useAttempt } from '@/hooks/useAttempt'
import { useStudyStreak } from '@/hooks/useStudyStreak'
import { createClient } from '@/lib/supabase/client'
import { formatMinutes } from '@/lib/utils'
import type { DailyLog, StudySession, Section } from '@/types'

const DAY_LABELS_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const SESSION_TYPE_COLORS: Record<string, string> = {
  concept_learning: 'hsl(217 91% 60%)',
  practice: 'hsl(158 64% 52%)',
  revision: 'hsl(43 96% 56%)',
  mock_analysis: 'hsl(280 65% 60%)',
  other: 'hsl(215 20% 55%)',
}

interface HeatmapDay {
  date: string
  minutes: number
}

export default function AnalyticsPage() {
  const { activeAttempt } = useAttempt()
  const [userId, setUserId] = useState<string | undefined>()
  const [heatmap, setHeatmap] = useState<HeatmapDay[]>([])
  const [sectionData, setSectionData] = useState<{ name: string; value: number }[]>([])
  const [typeData, setTypeData] = useState<{ name: string; value: number }[]>([])
  const [dayOfWeekData, setDayOfWeekData] = useState<{ day: string; minutes: number }[]>([])
  const [weeklyData, setWeeklyData] = useState<{ week: string; hours: number }[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const streak = useStudyStreak(userId)

  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => setUserId(data.user?.id))
  }, [])

  useEffect(() => {
    if (!userId || !activeAttempt) return

    async function load() {
      const supabase = createClient()
      const [{ data: sessions }, { data: dailyLogs }, { data: sections }] = await Promise.all([
        supabase
          .from('study_sessions')
          .select('*')
          .eq('user_id', userId!)
          .eq('attempt_id', activeAttempt!.id)
          .order('started_at', { ascending: true }),
        supabase
          .from('daily_logs')
          .select('*')
          .eq('user_id', userId!)
          .order('log_date', { ascending: true }),
        supabase.from('sections').select('*'),
      ])

      // Heatmap
      setHeatmap(
        (dailyLogs ?? []).map((l: DailyLog) => ({
          date: l.log_date,
          minutes: l.total_minutes_studied,
        })),
      )

      // Section distribution
      const sectionMinutes = new Map<string, number>()
      const sectionMap = new Map((sections ?? []).map((s: Section) => [s.id, s.name]))
      ;(sessions ?? []).forEach((s: StudySession & { section_id?: string }) => {
        if (s.session_type && s.duration_minutes) {
          // Use topic's section (simplified — stored in session via topic lookup)
        }
      })
      // For now use session type distribution (section lookup would need a join)
      const typeMinutes = new Map<string, number>()
      ;(sessions ?? []).forEach((s: StudySession) => {
        typeMinutes.set(s.session_type, (typeMinutes.get(s.session_type) ?? 0) + s.duration_minutes)
      })
      const typeLabels: Record<string, string> = {
        concept_learning: 'Concepts',
        practice: 'Practice',
        revision: 'Revision',
        mock_analysis: 'Mock Analysis',
        other: 'Other',
      }
      setTypeData(
        Array.from(typeMinutes.entries()).map(([k, v]) => ({
          name: typeLabels[k] ?? k,
          value: Math.round(v / 60 * 10) / 10,
        })),
      )

      // Day of week distribution
      const dowMinutes = Array(7).fill(0)
      ;(dailyLogs ?? []).forEach((l: DailyLog) => {
        const dow = (new Date(l.log_date).getDay() + 6) % 7 // Mon=0
        dowMinutes[dow] += l.total_minutes_studied
      })
      setDayOfWeekData(DAY_LABELS_SHORT.map((day, i) => ({ day, minutes: dowMinutes[i] })))

      // Weekly trend (last 12 weeks)
      const weeklyMap = new Map<string, number>()
      ;(dailyLogs ?? []).forEach((l: DailyLog) => {
        const d = new Date(l.log_date)
        const mon = new Date(d)
        mon.setDate(d.getDate() - ((d.getDay() + 6) % 7))
        const key = mon.toISOString().split('T')[0]
        weeklyMap.set(key, (weeklyMap.get(key) ?? 0) + l.total_minutes_studied)
      })
      const weeks = Array.from(weeklyMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-12)
        .map(([date, mins]) => ({
          week: new Date(date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
          hours: Math.round((mins / 60) * 10) / 10,
        }))
      setWeeklyData(weeks)

      setIsLoading(false)
    }
    load()
  }, [userId, activeAttempt])

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    )
  }

  function getHeatmapColor(minutes: number): string {
    if (minutes === 0) return 'bg-secondary'
    if (minutes < 30) return 'bg-primary/20'
    if (minutes < 60) return 'bg-primary/40'
    if (minutes < 120) return 'bg-primary/70'
    return 'bg-primary'
  }

  // Last 16 weeks of heatmap
  const today = new Date()
  const heatmapDays: HeatmapDay[] = []
  const heatmapMap = new Map(heatmap.map((h) => [h.date, h.minutes]))
  for (let i = 111; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(today.getDate() - i)
    const dateStr = d.toISOString().split('T')[0]
    heatmapDays.push({ date: dateStr, minutes: heatmapMap.get(dateStr) ?? 0 })
  }

  const PIE_COLORS = ['hsl(217 91% 60%)', 'hsl(158 64% 52%)', 'hsl(43 96% 56%)', 'hsl(280 65% 60%)', 'hsl(215 20% 55%)']

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold">Study Analytics</h1>

      {/* Streak stats */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { icon: Flame, label: 'Current Streak', value: `${streak.current_streak} days`, color: 'text-orange-400' },
          { icon: CalendarDays, label: 'Longest Streak', value: `${streak.longest_streak} days`, color: 'text-primary' },
          { icon: BookOpen, label: 'Total Study Days', value: `${streak.total_study_days}`, color: 'text-success' },
          { icon: Clock, label: 'Total Hours', value: `${streak.total_hours}h`, color: 'text-purple-400' },
        ].map(({ icon: Icon, label, value, color }) => (
          <Card key={label}>
            <CardContent className="py-3">
              <div className="flex items-center gap-2">
                <Icon className={`h-4 w-4 ${color}`} />
                <p className="text-xs text-muted-foreground">{label}</p>
              </div>
              <p className={`text-xl font-bold tabular-nums mt-1 ${color}`}>{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Heatmap calendar */}
      <Card>
        <CardHeader><CardTitle>Study Calendar (16 weeks)</CardTitle></CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-1">
            {heatmapDays.map((day) => (
              <div
                key={day.date}
                className={`h-4 w-4 rounded-sm ${getHeatmapColor(day.minutes)} transition-colors`}
                title={`${day.date}: ${formatMinutes(day.minutes)}`}
              />
            ))}
          </div>
          <div className="flex items-center gap-2 mt-3 text-xs text-muted-foreground">
            <span>Less</span>
            {['bg-secondary', 'bg-primary/20', 'bg-primary/40', 'bg-primary/70', 'bg-primary'].map((c) => (
              <div key={c} className={`h-3.5 w-3.5 rounded-sm ${c}`} />
            ))}
            <span>More</span>
          </div>
        </CardContent>
      </Card>

      {/* Session type distribution */}
      {typeData.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Study Mix (by type)</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={typeData} cx="50%" cy="50%" innerRadius={45} outerRadius={75} paddingAngle={3} dataKey="value">
                  {typeData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: 'hsl(222 40% 11%)', border: '1px solid hsl(222 30% 18%)', borderRadius: '8px', color: 'hsl(210 40% 95%)', fontSize: '12px' }}
                  formatter={(val) => [`${val}h`, '']}
                />
                <Legend iconType="circle" iconSize={8} formatter={(val) => <span className="text-xs text-foreground">{val}</span>} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Day of week distribution */}
      {dayOfWeekData.some((d) => d.minutes > 0) && (
        <Card>
          <CardHeader><CardTitle>Study by Day of Week</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={130}>
              <BarChart data={dayOfWeekData} barCategoryGap="20%" margin={{ top: 5, right: 0, left: -24, bottom: 0 }}>
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'hsl(215 20% 55%)' }} axisLine={false} tickLine={false} />
                <YAxis hide />
                <Tooltip
                  contentStyle={{ background: 'hsl(222 40% 11%)', border: '1px solid hsl(222 30% 18%)', borderRadius: '8px', fontSize: '12px', color: 'hsl(210 40% 95%)' }}
                  formatter={(val) => [formatMinutes(Number(val)), 'Average']}
                />
                <Bar dataKey="minutes" radius={[4, 4, 0, 0]}>
                  {dayOfWeekData.map((d, i) => (
                    <Cell key={i} fill={i >= 5 ? 'hsl(158 64% 52% / 0.8)' : 'hsl(217 91% 60% / 0.7)'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Weekly trend */}
      {weeklyData.length > 1 && (
        <Card>
          <CardHeader><CardTitle>Weekly Hours Trend</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={130}>
              <BarChart data={weeklyData} barCategoryGap="20%" margin={{ top: 5, right: 0, left: -24, bottom: 0 }}>
                <XAxis dataKey="week" tick={{ fontSize: 9, fill: 'hsl(215 20% 55%)' }} axisLine={false} tickLine={false} />
                <YAxis hide />
                <Tooltip
                  contentStyle={{ background: 'hsl(222 40% 11%)', border: '1px solid hsl(222 30% 18%)', borderRadius: '8px', fontSize: '12px', color: 'hsl(210 40% 95%)' }}
                  formatter={(val) => [`${val}h`, 'Hours']}
                />
                <Bar dataKey="hours" fill="hsl(217 91% 60% / 0.7)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
