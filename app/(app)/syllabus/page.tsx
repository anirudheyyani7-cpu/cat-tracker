'use client'

/**
 * Syllabus Tracker — full CAT topic tree with status tracking, confidence, and notes.
 * Organized in section tabs: VARC | DILR | QA.
 */

import { useEffect, useState, useCallback } from 'react'
import { AlertTriangle, BookOpen } from 'lucide-react'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { TopicCard } from '@/components/features/syllabus/TopicCard'
import { EmptyState } from '@/components/features/shared/EmptyState'
import { Progress } from '@/components/ui/progress'
import { useAttempt } from '@/hooks/useAttempt'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { NEGLECTED_TOPIC_THRESHOLD_DAYS } from '@/constants/study'
import { differenceInDays } from 'date-fns'
import type { Topic, TopicProgress, Section } from '@/types'

interface TopicWithData extends Topic {
  progress: TopicProgress | null
  totalMinutesStudied: number
  lastStudiedAt: string | null
}

interface SectionWithTopics {
  section: Section
  topics: TopicWithData[]
}

export default function SyllabusPage() {
  const { activeAttempt } = useAttempt()
  const [userId, setUserId] = useState<string | null>(null)
  const [sections, setSections] = useState<SectionWithTopics[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [activeSection, setActiveSection] = useState<string>('')

  // Get user
  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => setUserId(data.user?.id ?? null))
  }, [])

  const loadData = useCallback(async () => {
    if (!userId || !activeAttempt) return
    setIsLoading(true)

    const supabase = createClient()

    const [{ data: sectionData }, { data: topicData }, { data: progressData }, { data: sessionData }] =
      await Promise.all([
        supabase.from('sections').select('*').order('name'),
        supabase.from('topics').select('*').order('name'),
        supabase
          .from('topic_progress')
          .select('*')
          .eq('user_id', userId)
          .eq('attempt_id', activeAttempt.id),
        supabase
          .from('study_sessions')
          .select('topic_id, duration_minutes, ended_at')
          .eq('user_id', userId)
          .eq('attempt_id', activeAttempt.id)
          .not('topic_id', 'is', null),
      ])

    if (!sectionData || !topicData) {
      toast.error('Failed to load syllabus')
      setIsLoading(false)
      return
    }

    const progressMap = new Map<string, TopicProgress>()
    progressData?.forEach((p: TopicProgress) => progressMap.set(p.topic_id, p))

    // Aggregate minutes and last-studied per topic
    const minutesMap = new Map<string, number>()
    const lastStudiedMap = new Map<string, string>()
    sessionData?.forEach(
      (s: { topic_id: string; duration_minutes: number; ended_at: string }) => {
        minutesMap.set(s.topic_id, (minutesMap.get(s.topic_id) ?? 0) + s.duration_minutes)
        const existing = lastStudiedMap.get(s.topic_id)
        if (!existing || s.ended_at > existing) lastStudiedMap.set(s.topic_id, s.ended_at)
      },
    )

    const result: SectionWithTopics[] = sectionData.map((section: Section) => ({
      section,
      topics: (topicData as Topic[])
        .filter((t) => t.section_id === section.id)
        .map((t) => ({
          ...t,
          progress: progressMap.get(t.id) ?? null,
          totalMinutesStudied: minutesMap.get(t.id) ?? 0,
          lastStudiedAt: lastStudiedMap.get(t.id) ?? null,
        })),
    }))

    setSections(result)
    if (!activeSection && result.length > 0) setActiveSection(result[0].section.id)
    setIsLoading(false)
  }, [userId, activeAttempt, activeSection])

  useEffect(() => {
    loadData()
  }, [loadData])

  // Neglected topics: not studied in 14+ days and not confident
  const neglectedTopics = sections.flatMap((s) =>
    s.topics.filter((t) => {
      if (t.progress?.status === 'confident') return false
      const lastStudied = t.lastStudiedAt ?? t.progress?.last_studied_at
      if (!lastStudied) return false
      return differenceInDays(new Date(), new Date(lastStudied)) >= NEGLECTED_TOPIC_THRESHOLD_DAYS
    }),
  )

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-foreground">Syllabus Tracker</h1>

      {/* Neglected topics alert */}
      {neglectedTopics.length > 0 && (
        <div className="flex items-start gap-3 rounded-xl bg-warning/10 border border-warning/30 p-3">
          <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
          <p className="text-xs text-warning">
            <span className="font-semibold">{neglectedTopics.length} topic{neglectedTopics.length > 1 ? 's' : ''} neglected</span>
            {' '}— not studied in {NEGLECTED_TOPIC_THRESHOLD_DAYS}+ days:{' '}
            {neglectedTopics.slice(0, 3).map((t) => t.name).join(', ')}
            {neglectedTopics.length > 3 && ` and ${neglectedTopics.length - 3} more`}.
          </p>
        </div>
      )}

      {sections.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Syllabus not loaded"
          description="Run the database seed script to populate the CAT syllabus."
        />
      ) : (
        <Tabs value={activeSection} onValueChange={setActiveSection}>
          <TabsList className="w-full">
            {sections.map(({ section }) => (
              <TabsTrigger key={section.id} value={section.id} className="flex-1">
                {section.name}
              </TabsTrigger>
            ))}
          </TabsList>

          {sections.map(({ section, topics }) => {
            const confident = topics.filter(
              (t) => t.progress?.status === 'confident' || t.progress?.status === 'revision',
            ).length
            const pct = topics.length > 0 ? Math.round((confident / topics.length) * 100) : 0

            return (
              <TabsContent key={section.id} value={section.id} className="space-y-3">
                {/* Section summary */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{confident}/{topics.length} topics at revision/confident</span>
                    <span>{pct}%</span>
                  </div>
                  <Progress value={pct} className="h-2" />
                </div>

                {/* Topic cards */}
                {topics.length === 0 ? (
                  <EmptyState
                    icon={BookOpen}
                    title="No topics found"
                    description="The syllabus data for this section hasn't been seeded yet."
                  />
                ) : (
                  <div className="space-y-2">
                    {topics.map((topic) => (
                      <TopicCard
                        key={topic.id}
                        topic={topic}
                        progress={topic.progress}
                        totalMinutesStudied={topic.totalMinutesStudied}
                        lastStudiedAt={topic.lastStudiedAt}
                        userId={userId!}
                        attemptId={activeAttempt!.id}
                        onUpdate={loadData}
                      />
                    ))}
                  </div>
                )}
              </TabsContent>
            )
          })}
        </Tabs>
      )}
    </div>
  )
}
