'use client'

/**
 * Weekly study summary card — Mon-Sun bar chart with daily goal line.
 * Shows total hours this week vs. weekly target.
 */

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  Cell,
} from 'recharts'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { formatMinutes } from '@/lib/utils'

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

interface WeekSummaryCardProps {
  minutesByDay: number[]
  dailyGoalMinutes: number
}

export function WeekSummaryCard({ minutesByDay, dailyGoalMinutes }: WeekSummaryCardProps) {
  const totalMinutes = minutesByDay.reduce((s, m) => s + m, 0)
  const weeklyTarget = dailyGoalMinutes * 7

  const data = DAY_LABELS.map((day, i) => ({
    day,
    minutes: minutesByDay[i] ?? 0,
  }))

  const todayIndex = (new Date().getDay() + 6) % 7 // Mon=0 … Sun=6

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>This Week</CardTitle>
          <span className="text-xs text-muted-foreground tabular-nums">
            {formatMinutes(totalMinutes)} / {formatMinutes(weeklyTarget)}
          </span>
        </div>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={100}>
          <BarChart data={data} barCategoryGap="20%" margin={{ top: 8, right: 0, left: -24, bottom: 0 }}>
            <XAxis
              dataKey="day"
              tick={{ fontSize: 10, fill: 'hsl(215 20% 55%)' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis hide />
            <Tooltip
              contentStyle={{
                background: 'hsl(222 40% 11%)',
                border: '1px solid hsl(222 30% 18%)',
                borderRadius: '8px',
                fontSize: '12px',
                color: 'hsl(210 40% 95%)',
              }}
              formatter={(val) => [formatMinutes(Number(val)), 'Studied']}
              cursor={{ fill: 'hsl(222 30% 16%)' }}
            />
            <ReferenceLine
              y={dailyGoalMinutes}
              stroke="hsl(217 91% 60% / 0.4)"
              strokeDasharray="3 3"
              strokeWidth={1}
            />
            <Bar dataKey="minutes" radius={[4, 4, 0, 0]}>
              {data.map((_, index) => (
                <Cell
                  key={index}
                  fill={
                    index === todayIndex
                      ? 'hsl(217 91% 60%)'
                      : data[index].minutes >= dailyGoalMinutes
                        ? 'hsl(158 64% 52% / 0.7)'
                        : 'hsl(217 91% 60% / 0.35)'
                  }
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
