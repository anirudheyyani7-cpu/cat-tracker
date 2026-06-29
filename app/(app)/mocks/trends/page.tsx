'use client'

/**
 * Mock trends page — line charts tracking score/percentile over time,
 * section-wise trends, and consistently weak topic analysis.
 */

import { useEffect, useState } from 'react'
import { TrendingDown, AlertTriangle } from 'lucide-react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/features/shared/EmptyState'
import { useAttempt } from '@/hooks/useAttempt'
import { createClient } from '@/lib/supabase/client'
import { formatIST, calcAccuracy } from '@/lib/utils'
import type { MockTest, MockSectionScore, Section } from '@/types'

const SECTION_LINE_COLORS = ['hsl(217 91% 60%)', 'hsl(280 65% 60%)', 'hsl(158 64% 52%)']

export default function MockTrendsPage() {
  const { activeAttempt } = useAttempt()
  const [mocks, setMocks] = useState<(MockTest & { section_scores: MockSectionScore[] })[]>([])
  const [sections, setSections] = useState<Section[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (!activeAttempt) return

    async function load() {
      const supabase = createClient()
      const { data: user } = await supabase.auth.getUser()
      if (!user.user) return

      const [{ data: mockData }, { data: sectionData }] = await Promise.all([
        supabase
          .from('mock_tests')
          .select('*')
          .eq('user_id', user.user.id)
          .eq('attempt_id', activeAttempt!.id)
          .order('test_date', { ascending: true }),
        supabase.from('sections').select('*'),
      ])

      setSections(sectionData ?? [])

      if (mockData && mockData.length > 0) {
        const ids = mockData.map((m: MockTest) => m.id)
        const { data: scoreData } = await supabase
          .from('mock_section_scores')
          .select('*')
          .in('mock_test_id', ids)

        const scoresMap = new Map<string, MockSectionScore[]>()
        scoreData?.forEach((s: MockSectionScore) => {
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
      }
      setIsLoading(false)
    }
    load()
  }, [activeAttempt])

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (mocks.length < 2) {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-bold">Mock Trends</h1>
        <EmptyState
          icon={TrendingDown}
          title="Not enough data yet"
          description="Log at least 2 mock tests to see trends and weak topic analysis."
          actionLabel="Add Mock"
          onAction={() => (window.location.href = '/mocks/new')}
        />
      </div>
    )
  }

  // Chart data: one point per mock
  const trendData = mocks.map((m) => {
    const point: Record<string, string | number | null> = {
      name: formatIST(m.test_date, 'dd MMM'),
      percentile: m.overall_percentile,
    }
    m.section_scores.forEach((ss) => {
      const sName = sections.find((s) => s.id === ss.section_id)?.name ?? '?'
      point[sName] = ss.percentile
    })
    return point
  })

  // Weak topics: accuracy < 50% across 3+ mocks
  const topicAccMap = new Map<string, { name: string; attempts: number; total: number; correct: number }>()
  // (Simplified — based on section accuracy for now)
  const weakSections = sections.filter((section) => {
    const scores = mocks
      .flatMap((m) => m.section_scores)
      .filter((ss) => ss.section_id === section.id)
    if (scores.length < 3) return false
    const totalAcc = scores.reduce(
      (s, ss) => s + calcAccuracy(ss.questions_correct, ss.questions_attempted),
      0,
    )
    return totalAcc / scores.length < 50
  })

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold">Mock Trends</h1>

      {/* Overall percentile trend */}
      {mocks.some((m) => m.overall_percentile != null) && (
        <Card>
          <CardHeader><CardTitle>Overall Percentile</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={trendData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(222 30% 18%)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(215 20% 55%)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'hsl(215 20% 55%)' }} domain={[0, 100]} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: 'hsl(222 40% 11%)', border: '1px solid hsl(222 30% 18%)', borderRadius: '8px', color: 'hsl(210 40% 95%)', fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="percentile"
                  stroke="hsl(217 91% 60%)"
                  strokeWidth={2}
                  dot={{ fill: 'hsl(217 91% 60%)', r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Section-wise percentile trends */}
      <Card>
        <CardHeader><CardTitle>Section Percentiles</CardTitle></CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={trendData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(222 30% 18%)" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(215 20% 55%)' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'hsl(215 20% 55%)' }} domain={[0, 100]} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: 'hsl(222 40% 11%)', border: '1px solid hsl(222 30% 18%)', borderRadius: '8px', color: 'hsl(210 40% 95%)', fontSize: '12px' }} />
              <Legend iconType="circle" iconSize={8} formatter={(val) => <span className="text-xs">{val}</span>} />
              {sections.map((s, i) => (
                <Line
                  key={s.id}
                  type="monotone"
                  dataKey={s.name}
                  stroke={SECTION_LINE_COLORS[i % SECTION_LINE_COLORS.length]}
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  connectNulls
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Weak sections alert */}
      {weakSections.length > 0 && (
        <Card className="border-warning/30 bg-warning/5">
          <CardHeader>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-warning" />
              <CardTitle className="text-warning">Consistently Weak Sections</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-2">
              These sections have had below-50% accuracy across 3+ mocks:
            </p>
            <div className="flex flex-wrap gap-2">
              {weakSections.map((s) => (
                <div key={s.id} className="rounded-lg bg-warning/10 px-3 py-1.5 text-sm font-medium text-warning">
                  {s.name}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
