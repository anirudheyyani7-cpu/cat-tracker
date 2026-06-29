'use client'

/**
 * Syllabus snapshot card — 3 horizontal progress bars per section.
 * Links to the full Syllabus Tracker page.
 */

import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'

interface SectionProgress {
  name: string
  total: number
  confident: number
}

interface SyllabusSnapshotCardProps {
  sections: SectionProgress[]
}

const SECTION_COLORS: Record<string, string> = {
  VARC: 'from-blue-500 to-cyan-400',
  DILR: 'from-purple-500 to-pink-400',
  QA: 'from-emerald-500 to-teal-400',
}

export function SyllabusSnapshotCard({ sections }: SyllabusSnapshotCardProps) {
  return (
    <Link href="/syllabus">
      <Card className="hover:border-primary/40 transition-colors duration-200 cursor-pointer">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Syllabus Progress</CardTitle>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {sections.map((section) => {
            const pct = section.total > 0 ? Math.round((section.confident / section.total) * 100) : 0
            return (
              <div key={section.name} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-foreground">{section.name}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {section.confident}/{section.total} confident
                  </span>
                </div>
                <Progress
                  value={pct}
                  className="h-2"
                  indicatorClassName={`bg-gradient-to-r ${SECTION_COLORS[section.name] ?? 'from-primary to-cyan-400'}`}
                />
              </div>
            )
          })}
        </CardContent>
      </Card>
    </Link>
  )
}
