'use client'

/**
 * Mock test detail view — full breakdown with donut charts and section scores.
 */

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ChevronLeft, Clock, Target, CheckCircle2, XCircle } from 'lucide-react'
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { createClient } from '@/lib/supabase/client'
import { formatIST, calcAccuracy } from '@/lib/utils'
import { toast } from 'sonner'
import type { MockTest, MockSectionScore, Section } from '@/types'

interface MockDetail extends MockTest {
  section_scores: (MockSectionScore & { section_name: string })[]
}

const SECTION_COLORS = ['hsl(217 91% 60%)', 'hsl(280 65% 60%)', 'hsl(158 64% 52%)']

export default function MockDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [mock, setMock] = useState<MockDetail | null>(null)
  const [sections, setSections] = useState<Section[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const [{ data: mockData, error }, { data: sectionData }, { data: scoreData }] =
        await Promise.all([
          supabase.from('mock_tests').select('*').eq('id', id).single(),
          supabase.from('sections').select('*'),
          supabase.from('mock_section_scores').select('*').eq('mock_test_id', id),
        ])

      if (error || !mockData) {
        toast.error('Mock not found')
        router.push('/mocks')
        return
      }

      const sectionMap = new Map((sectionData ?? []).map((s: Section) => [s.id, s.name]))
      setSections(sectionData ?? [])
      setMock({
        ...mockData,
        section_scores: (scoreData ?? []).map((ss: MockSectionScore) => ({
          ...ss,
          section_name: sectionMap.get(ss.section_id) ?? '?',
        })),
      })
      setIsLoading(false)
    }
    load()
  }, [id, router])

  if (isLoading || !mock) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    )
  }

  const overallAccuracy = calcAccuracy(mock.total_questions_correct, mock.total_questions_attempted)

  const correctWrongData = [
    { name: 'Correct', value: mock.total_questions_correct },
    { name: 'Wrong', value: mock.total_questions_wrong },
    { name: 'Skipped', value: mock.total_questions_skipped },
  ].filter((d) => d.value > 0)

  const timeData = mock.section_scores.map((ss, i) => ({
    name: ss.section_name,
    value: ss.time_spent_minutes,
    color: SECTION_COLORS[i % SECTION_COLORS.length],
  }))

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon-sm" onClick={() => router.back()}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-lg font-bold text-foreground">{mock.test_name}</h1>
          <p className="text-xs text-muted-foreground">
            {formatIST(mock.test_date)}{' '}
            {mock.test_provider && `• ${mock.test_provider}`}
          </p>
        </div>
      </div>

      {/* Overall stats */}
      <div className="grid grid-cols-2 gap-3">
        {mock.overall_percentile != null && (
          <Card>
            <CardContent className="py-4 text-center">
              <p className="text-2xl font-bold tabular-nums text-primary">
                {mock.overall_percentile.toFixed(1)}%ile
              </p>
              <p className="text-xs text-muted-foreground">Overall Percentile</p>
            </CardContent>
          </Card>
        )}
        <Card>
          <CardContent className="py-4 text-center">
            <p className="text-2xl font-bold tabular-nums text-foreground">{overallAccuracy}%</p>
            <p className="text-xs text-muted-foreground">Accuracy</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-success" />
              <span className="text-sm font-semibold tabular-nums">{mock.total_questions_correct}</span>
              <span className="text-xs text-muted-foreground">correct</span>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <XCircle className="h-4 w-4 text-danger" />
              <span className="text-sm font-semibold tabular-nums">{mock.total_questions_wrong}</span>
              <span className="text-xs text-muted-foreground">wrong</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-4">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-semibold tabular-nums">{mock.total_time_minutes}m</span>
              <span className="text-xs text-muted-foreground">total</span>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <Target className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-semibold tabular-nums">{mock.total_questions_attempted}</span>
              <span className="text-xs text-muted-foreground">attempted</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Section scores */}
      {mock.section_scores.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Section Breakdown</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {mock.section_scores.map((ss, i) => {
              const acc = calcAccuracy(ss.questions_correct, ss.questions_attempted)
              return (
                <div key={ss.id} className="p-3 rounded-xl bg-secondary space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm" style={{ color: SECTION_COLORS[i % SECTION_COLORS.length] }}>
                      {ss.section_name}
                    </span>
                    <div className="text-right">
                      {ss.percentile != null && (
                        <span className="text-sm font-bold tabular-nums">{ss.percentile.toFixed(1)}%ile</span>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-2 text-center text-xs">
                    <div>
                      <p className="font-semibold tabular-nums text-foreground">{ss.questions_attempted}</p>
                      <p className="text-muted-foreground">Att</p>
                    </div>
                    <div>
                      <p className="font-semibold tabular-nums text-success">{ss.questions_correct}</p>
                      <p className="text-muted-foreground">Cor</p>
                    </div>
                    <div>
                      <p className="font-semibold tabular-nums text-danger">{ss.questions_wrong}</p>
                      <p className="text-muted-foreground">Wng</p>
                    </div>
                    <div>
                      <p className="font-semibold tabular-nums">{acc}%</p>
                      <p className="text-muted-foreground">Acc</p>
                    </div>
                  </div>
                </div>
              )
            })}
          </CardContent>
        </Card>
      )}

      {/* Accuracy donut chart */}
      {correctWrongData.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Attempt Breakdown</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={correctWrongData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                  {correctWrongData.map((_, i) => (
                    <Cell
                      key={i}
                      fill={
                        i === 0 ? 'hsl(158 64% 52%)' : i === 1 ? 'hsl(355 78% 60%)' : 'hsl(215 20% 40%)'
                      }
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: 'hsl(222 40% 11%)', border: '1px solid hsl(222 30% 18%)', borderRadius: '8px', color: 'hsl(210 40% 95%)' }}
                />
                <Legend iconType="circle" iconSize={8} formatter={(val) => <span className="text-xs text-foreground">{val}</span>} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Notes */}
      {mock.notes && (
        <Card>
          <CardHeader><CardTitle>Reflections</CardTitle></CardHeader>
          <CardContent>
            <p className="text-sm text-foreground whitespace-pre-wrap">{mock.notes}</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
