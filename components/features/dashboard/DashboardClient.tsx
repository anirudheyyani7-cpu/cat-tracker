'use client'

/**
 * Client-side dashboard orchestrator.
 * Fetches dashboard stats for the active attempt and renders all cards.
 */

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAttempt } from '@/hooks/useAttempt'
import { useStudyStreak } from '@/hooks/useStudyStreak'
import { AttemptSwitcher } from '@/components/features/shared/AttemptSwitcher'
import { CountdownCard } from './CountdownCard'
import { TodayProgressCard } from './TodayProgressCard'
import { WeekSummaryCard } from './WeekSummaryCard'
import { SyllabusSnapshotCard } from './SyllabusSnapshotCard'
import { RecentMockCard, NoMockCard } from './RecentMockCard'
import { AiNudgeCard } from './AiNudgeCard'
import { Skeleton } from '@/components/ui/skeleton'
import { todayUTC, weekStartDate } from '@/lib/utils'
import { DEFAULT_DAILY_GOAL_MINUTES } from '@/constants/study'
import type { Profile, MockTest, MockSectionScore, TopicProgress } from '@/types'

interface DashboardClientProps {
  userId: string
  profile: Profile | null
}

interface DashboardData {
  todayMinutes: number
  weekMinutes: number[]
  sections: { id: string; name: string }[]
  sectionProgress: { name: string; total: number; confident: number }[]
  latestMock: (MockTest & { section_scores: MockSectionScore[] }) | null
  previousMock: MockTest | null
}

export function DashboardClient({ userId, profile }: DashboardClientProps) {
  const { activeAttempt, isLoading: attemptLoading } = useAttempt()
  const streak = useStudyStreak(userId)
  const [data, setData] = useState<DashboardData | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const dailyGoal = profile?.daily_study_goal_minutes ?? DEFAULT_DAILY_GOAL_MINUTES

  useEffect(() => {
    if (!activeAttempt || attemptLoading) return

    async function load() {
      setIsLoading(true)
      const supabase = createClient()

      // Today's minutes
      const today = todayUTC()
      const { data: todayLog } = await supabase
        .from('daily_logs')
        .select('total_minutes_studied')
        .eq('user_id', userId)
        .eq('log_date', today)
        .single()

      // This week's daily logs (Mon–Sun)
      const weekStart = weekStartDate()
      const { data: weekLogs } = await supabase
        .from('daily_logs')
        .select('log_date, total_minutes_studied')
        .eq('user_id', userId)
        .gte('log_date', weekStart)
        .lte('log_date', today)

      const weekMinutes = Array(7).fill(0)
      const weekStartMs = new Date(weekStart).getTime()
      weekLogs?.forEach((log: { log_date: string; total_minutes_studied: number }) => {
        const dayIndex = Math.floor((new Date(log.log_date).getTime() - weekStartMs) / 86400000)
        if (dayIndex >= 0 && dayIndex < 7) weekMinutes[dayIndex] = log.total_minutes_studied
      })

      // Sections
      const { data: sections } = await supabase.from('sections').select('id, name')

      // Topic progress for syllabus snapshot
      const { data: topics } = await supabase
        .from('topics')
        .select('id, section_id')

      const { data: progressRows } = await supabase
        .from('topic_progress')
        .select('topic_id, status')
        .eq('user_id', userId)
        .eq('attempt_id', activeAttempt!.id)

      const progressMap = new Map<string, string>()
      progressRows?.forEach((p: { topic_id: string; status: string }) => {
        progressMap.set(p.topic_id, p.status)
      })

      const sectionProgress = (sections ?? []).map((s) => {
        const sectionTopics = (topics ?? []).filter((t) => t.section_id === s.id)
        const confident = sectionTopics.filter(
          (t) => progressMap.get(t.id) === 'confident' || progressMap.get(t.id) === 'revision',
        ).length
        return { name: s.name, total: sectionTopics.length, confident }
      })

      // Latest 2 mocks
      const { data: mocks } = await supabase
        .from('mock_tests')
        .select('*')
        .eq('user_id', userId)
        .eq('attempt_id', activeAttempt!.id)
        .order('test_date', { ascending: false })
        .limit(2)

      let latestMock = null
      if (mocks && mocks.length > 0) {
        const { data: sectionScores } = await supabase
          .from('mock_section_scores')
          .select('*')
          .eq('mock_test_id', mocks[0].id)
        latestMock = { ...mocks[0], section_scores: sectionScores ?? [] }
      }

      setData({
        todayMinutes: todayLog?.total_minutes_studied ?? 0,
        weekMinutes,
        sections: sections ?? [],
        sectionProgress,
        latestMock,
        previousMock: mocks?.[1] ?? null,
      })
      setIsLoading(false)
    }

    load()
  }, [activeAttempt, attemptLoading, userId])

  const attemptLabel =
    activeAttempt?.label === 'nov_2026' ? 'CAT 2026' : 'CAT 2027'

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Dashboard</h1>
          <p className="text-xs text-muted-foreground">Your prep at a glance</p>
        </div>
        <AttemptSwitcher />
      </div>

      {/* Cards */}
      {attemptLoading || isLoading || !activeAttempt ? (
        <div className="space-y-4">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : (
        <>
          <CountdownCard examDate={activeAttempt.exam_date} attemptLabel={attemptLabel} />

          <TodayProgressCard
            minutesStudied={data?.todayMinutes ?? 0}
            dailyGoalMinutes={dailyGoal}
            currentStreak={streak.current_streak}
          />

          <WeekSummaryCard
            minutesByDay={data?.weekMinutes ?? Array(7).fill(0)}
            dailyGoalMinutes={dailyGoal}
          />

          <SyllabusSnapshotCard sections={data?.sectionProgress ?? []} />

          {data?.latestMock ? (
            <RecentMockCard
              latestMock={data.latestMock}
              previousMock={data.previousMock}
              sections={data.sections}
            />
          ) : (
            <NoMockCard />
          )}

          <AiNudgeCard attemptId={activeAttempt.id} />
        </>
      )}
    </div>
  )
}
