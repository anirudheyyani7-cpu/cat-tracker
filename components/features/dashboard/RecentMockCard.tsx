'use client'

/**
 * Most recent mock test score card with delta vs. previous mock.
 */

import Link from 'next/link'
import { TrendingUp, TrendingDown, Minus, ChevronRight, FileBarChart } from 'lucide-react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { formatIST } from '@/lib/utils'
import type { MockTest, MockSectionScore } from '@/types'

interface RecentMockCardProps {
  latestMock: MockTest & { section_scores: MockSectionScore[] }
  previousMock: MockTest | null
  sections: { id: string; name: string }[]
}

export function RecentMockCard({ latestMock, previousMock, sections }: RecentMockCardProps) {
  const delta =
    latestMock.overall_percentile != null && previousMock?.overall_percentile != null
      ? latestMock.overall_percentile - previousMock.overall_percentile
      : null

  const DeltaIcon =
    delta === null ? Minus : delta > 0 ? TrendingUp : delta < 0 ? TrendingDown : Minus
  const deltaColor =
    delta === null ? 'text-muted-foreground' : delta > 0 ? 'text-success' : delta < 0 ? 'text-danger' : 'text-muted-foreground'

  return (
    <Link href={`/mocks/${latestMock.id}`}>
      <Card className="hover:border-primary/40 transition-colors duration-200 cursor-pointer">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Latest Mock</CardTitle>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Test name and date */}
          <div className="flex items-start justify-between">
            <div>
              <p className="font-medium text-sm">{latestMock.test_name}</p>
              <p className="text-xs text-muted-foreground">{formatIST(latestMock.test_date)}</p>
            </div>
            {latestMock.overall_percentile != null && (
              <div className="text-right">
                <p className="text-lg font-bold tabular-nums text-foreground">
                  {latestMock.overall_percentile.toFixed(1)}%ile
                </p>
                {delta !== null && (
                  <div className={`flex items-center gap-0.5 justify-end ${deltaColor}`}>
                    <DeltaIcon className="h-3 w-3" />
                    <span className="text-xs tabular-nums">
                      {delta > 0 ? '+' : ''}{delta.toFixed(1)}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Section scores */}
          {latestMock.section_scores.length > 0 && (
            <div className="flex gap-2">
              {latestMock.section_scores.map((ss) => {
                const sectionName = sections.find((s) => s.id === ss.section_id)?.name ?? '—'
                return (
                  <div
                    key={ss.id}
                    className="flex-1 bg-secondary rounded-lg px-2 py-1.5 text-center"
                  >
                    <p className="text-[10px] text-muted-foreground font-medium">{sectionName}</p>
                    <p className="text-sm font-bold tabular-nums text-foreground">
                      {ss.percentile != null ? `${ss.percentile.toFixed(0)}%` : '—'}
                    </p>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </Link>
  )
}

export function NoMockCard() {
  return (
    <Link href="/mocks">
      <Card className="hover:border-primary/40 transition-colors duration-200 cursor-pointer">
        <CardContent className="flex items-center gap-3 py-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary">
            <FileBarChart className="h-5 w-5 text-muted-foreground" />
          </div>
          <div>
            <p className="text-sm font-medium">No mocks logged yet</p>
            <p className="text-xs text-muted-foreground">Log your first mock to track progress</p>
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground ml-auto" />
        </CardContent>
      </Card>
    </Link>
  )
}
