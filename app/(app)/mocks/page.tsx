'use client'

/**
 * Mock Tests list page — reverse-chronological list of all logged mocks.
 * Includes FAB to add a new mock.
 */

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { FileBarChart, Plus, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/features/shared/EmptyState'
import { AttemptSwitcher } from '@/components/features/shared/AttemptSwitcher'
import { useAttempt } from '@/hooks/useAttempt'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { formatIST, calcAccuracy } from '@/lib/utils'
import type { MockTest, MockSectionScore, Section } from '@/types'

interface MockWithSections extends MockTest {
  section_scores: MockSectionScore[]
}

export default function MocksPage() {
  const { activeAttempt } = useAttempt()
  const [mocks, setMocks] = useState<MockWithSections[]>([])
  const [sections, setSections] = useState<Section[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const loadMocks = useCallback(async () => {
    if (!activeAttempt) return
    setIsLoading(true)

    const supabase = createClient()
    const { data: user } = await supabase.auth.getUser()
    if (!user.user) return

    const [{ data: mockData, error }, { data: sectionData }] = await Promise.all([
      supabase
        .from('mock_tests')
        .select('*')
        .eq('user_id', user.user.id)
        .eq('attempt_id', activeAttempt.id)
        .order('test_date', { ascending: false }),
      supabase.from('sections').select('*'),
    ])

    if (error) {
      toast.error('Failed to load mocks')
      setIsLoading(false)
      return
    }

    setSections(sectionData ?? [])

    if (mockData && mockData.length > 0) {
      const ids = mockData.map((m: MockTest) => m.id)
      const { data: scores } = await supabase
        .from('mock_section_scores')
        .select('*')
        .in('mock_test_id', ids)

      const scoresMap = new Map<string, MockSectionScore[]>()
      scores?.forEach((s: MockSectionScore) => {
        const arr = scoresMap.get(s.mock_test_id) ?? []
        arr.push(s)
        scoresMap.set(s.mock_test_id, arr)
      })

      setMocks(
        mockData.map((m: MockTest) => ({
          ...m,
          section_scores: scoresMap.get(m.id) ?? [],
        })),
      )
    } else {
      setMocks([])
    }
    setIsLoading(false)
  }, [activeAttempt])

  useEffect(() => {
    loadMocks()
  }, [loadMocks])

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-28 w-full" />
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-foreground">Mock Tests</h1>
        <div className="flex items-center gap-2">
          <AttemptSwitcher />
          <Link href="/mocks/trends">
            <Button variant="ghost" size="sm">Trends</Button>
          </Link>
        </div>
      </div>

      {mocks.length === 0 ? (
        <EmptyState
          icon={FileBarChart}
          title="No mocks logged yet"
          description="After your first mock test, log it here to start tracking your progress across attempts."
          actionLabel="Log First Mock"
          onAction={() => (window.location.href = '/mocks/new')}
        />
      ) : (
        <div className="space-y-3">
          {mocks.map((mock, idx) => {
            const prevMock = mocks[idx + 1] ?? null
            const delta =
              mock.overall_percentile != null && prevMock?.overall_percentile != null
                ? mock.overall_percentile - prevMock.overall_percentile
                : null

            const DeltaIcon = delta === null ? Minus : delta > 0 ? TrendingUp : TrendingDown
            const deltaColor = delta === null ? 'text-muted-foreground' : delta > 0 ? 'text-success' : 'text-danger'

            return (
              <Link key={mock.id} href={`/mocks/${mock.id}`}>
                <Card className="hover:border-primary/40 transition-colors duration-200 cursor-pointer">
                  <CardContent className="py-3 px-4 space-y-3">
                    {/* Header */}
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-semibold text-sm">{mock.test_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatIST(mock.test_date)}{' '}
                          {mock.test_provider && `• ${mock.test_provider}`}
                        </p>
                      </div>
                      {mock.overall_percentile != null && (
                        <div className="text-right">
                          <p className="text-lg font-bold tabular-nums text-foreground">
                            {mock.overall_percentile.toFixed(1)}%ile
                          </p>
                          {delta !== null && (
                            <div className={`flex items-center gap-0.5 justify-end text-xs ${deltaColor}`}>
                              <DeltaIcon className="h-3 w-3" />
                              <span className="tabular-nums">
                                {delta > 0 ? '+' : ''}{delta.toFixed(1)}
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Section score pills */}
                    {mock.section_scores.length > 0 && (
                      <div className="flex gap-2">
                        {mock.section_scores.map((ss) => {
                          const sName = sections.find((s) => s.id === ss.section_id)?.name ?? '?'
                          const acc = calcAccuracy(ss.questions_correct, ss.questions_attempted)
                          return (
                            <div key={ss.id} className="flex-1 bg-secondary rounded-lg px-2 py-1.5 text-center">
                              <p className="text-[10px] text-muted-foreground font-medium">{sName}</p>
                              <p className="text-xs font-bold tabular-nums">
                                {ss.percentile != null ? `${ss.percentile.toFixed(0)}%` : `${acc}% acc`}
                              </p>
                            </div>
                          )
                        })}
                      </div>
                    )}

                    {/* Overall accuracy */}
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span>{mock.total_questions_attempted} attempted</span>
                      <span className="text-success">
                        {mock.total_questions_correct} correct
                      </span>
                      <span className="text-danger">{mock.total_questions_wrong} wrong</span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            )
          })}
        </div>
      )}

      {/* FAB */}
      <div className="fixed bottom-24 right-4 lg:bottom-6 lg:right-6 z-30">
        <Link href="/mocks/new">
          <Button size="lg" className="h-14 w-14 rounded-full shadow-2xl p-0">
            <Plus className="h-6 w-6" />
          </Button>
        </Link>
      </div>
    </div>
  )
}
