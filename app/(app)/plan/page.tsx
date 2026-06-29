'use client'

/**
 * Weekly Study Plan — Mon-Sun planner with time blocks.
 * Users create planned sessions; the app matches logged sessions to show adherence.
 */

import { useEffect, useState, useCallback } from 'react'
import { Plus, ChevronLeft, ChevronRight, CalendarDays, Check, X, Clock } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/features/shared/EmptyState'
import { Skeleton } from '@/components/ui/skeleton'
import { useAttempt } from '@/hooks/useAttempt'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { weekStartDate, formatMinutes } from '@/lib/utils'
import { addDays, format, parseISO } from 'date-fns'
import type { WeeklyPlanBlock, SessionType } from '@/types'

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const SESSION_TYPE_LABELS: Record<SessionType, string> = {
  concept_learning: 'Concepts',
  practice: 'Practice',
  revision: 'Revision',
  mock_analysis: 'Mock Analysis',
  other: 'Other',
}

const STATUS_BADGE: Record<string, { variant: 'success' | 'warning' | 'not_started' | 'outline'; label: string }> = {
  completed: { variant: 'success', label: 'Done' },
  skipped: { variant: 'warning', label: 'Skipped' },
  planned: { variant: 'not_started', label: 'Planned' },
}

export default function PlanPage() {
  const { activeAttempt } = useAttempt()
  const [userId, setUserId] = useState<string | null>(null)
  const [weekOffset, setWeekOffset] = useState(0) // 0 = current week
  const [blocks, setBlocks] = useState<WeeklyPlanBlock[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [addDayIndex, setAddDayIndex] = useState(0)

  // Add block form state
  const [newType, setNewType] = useState<SessionType>('practice')
  const [newDuration, setNewDuration] = useState('60')
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => setUserId(data.user?.id ?? null))
  }, [])

  const currentWeekStart = (() => {
    const base = parseISO(weekStartDate())
    return format(addDays(base, weekOffset * 7), 'yyyy-MM-dd')
  })()

  const loadBlocks = useCallback(async () => {
    if (!userId || !activeAttempt) return
    setIsLoading(true)

    const supabase = createClient()
    const { data, error } = await supabase
      .from('weekly_plan_blocks')
      .select('*')
      .eq('user_id', userId)
      .eq('attempt_id', activeAttempt.id)
      .eq('week_start_date', currentWeekStart)
      .order('day_of_week')

    if (error) toast.error('Failed to load plan')
    setBlocks(data ?? [])
    setIsLoading(false)
  }, [userId, activeAttempt, currentWeekStart])

  useEffect(() => {
    loadBlocks()
  }, [loadBlocks])

  async function addBlock() {
    if (!userId || !activeAttempt) return
    setIsSaving(true)
    const supabase = createClient()
    const { error } = await supabase.from('weekly_plan_blocks').insert({
      user_id: userId,
      attempt_id: activeAttempt.id,
      week_start_date: currentWeekStart,
      day_of_week: addDayIndex,
      session_type: newType,
      planned_duration_minutes: parseInt(newDuration) || 60,
      status: 'planned',
      is_recurring: false,
    })

    if (error) toast.error('Failed to add block')
    else {
      toast.success('Block added')
      setShowAddDialog(false)
      loadBlocks()
    }
    setIsSaving(false)
  }

  async function updateBlockStatus(blockId: string, status: 'planned' | 'completed' | 'skipped') {
    const supabase = createClient()
    const { error } = await supabase
      .from('weekly_plan_blocks')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', blockId)

    if (error) toast.error('Failed to update block')
    else loadBlocks()
  }

  const completedCount = blocks.filter((b) => b.status === 'completed').length
  const totalCount = blocks.length
  const adherence = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0

  const weekLabel = weekOffset === 0
    ? 'This Week'
    : weekOffset === 1
      ? 'Next Week'
      : weekOffset === -1
        ? 'Last Week'
        : format(parseISO(currentWeekStart), 'MMM d')

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Study Plan</h1>
        {totalCount > 0 && (
          <Badge variant={adherence >= 80 ? 'success' : adherence >= 50 ? 'practicing' : 'not_started'}>
            {adherence}% adherence
          </Badge>
        )}
      </div>

      {/* Week navigation */}
      <div className="flex items-center justify-between bg-secondary rounded-xl p-2">
        <Button variant="ghost" size="icon-sm" onClick={() => setWeekOffset((w) => w - 1)}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="text-sm font-semibold">{weekLabel}</span>
        <Button variant="ghost" size="icon-sm" onClick={() => setWeekOffset((w) => w + 1)}>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-24 w-full" />)}
        </div>
      ) : (
        <div className="space-y-3">
          {DAY_NAMES.map((dayName, dayIndex) => {
            const dayBlocks = blocks.filter((b) => b.day_of_week === dayIndex)
            const dayDate = format(addDays(parseISO(currentWeekStart), dayIndex), 'd MMM')
            const isToday = format(new Date(), 'yyyy-MM-dd') === format(addDays(parseISO(currentWeekStart), dayIndex), 'yyyy-MM-dd')

            return (
              <Card key={dayName} className={isToday ? 'border-primary/50' : ''}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <h3 className={`text-sm font-semibold ${isToday ? 'text-primary' : 'text-foreground'}`}>
                        {dayName}
                      </h3>
                      <span className="text-xs text-muted-foreground">{dayDate}</span>
                      {isToday && <Badge variant="learning">Today</Badge>}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => {
                        setAddDayIndex(dayIndex)
                        setShowAddDialog(true)
                      }}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  {dayBlocks.length === 0 ? (
                    <p className="text-xs text-muted-foreground py-1">No sessions planned</p>
                  ) : (
                    <div className="space-y-2">
                      {dayBlocks.map((block) => {
                        const { variant, label } = STATUS_BADGE[block.status]
                        return (
                          <div key={block.id} className="flex items-center gap-3 py-1">
                            <div className="flex-1 flex items-center gap-2">
                              <Clock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                              <span className="text-xs font-medium">
                                {SESSION_TYPE_LABELS[block.session_type]} — {formatMinutes(block.planned_duration_minutes)}
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Badge variant={variant}>{label}</Badge>
                              {block.status === 'planned' && (
                                <>
                                  <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    className="h-7 w-7 text-success"
                                    onClick={() => updateBlockStatus(block.id, 'completed')}
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    className="h-7 w-7 text-muted-foreground"
                                    onClick={() => updateBlockStatus(block.id, 'skipped')}
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </Button>
                                </>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Add block dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Block — {DAY_NAMES[addDayIndex]}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Session Type</Label>
              <Select value={newType} onValueChange={(v) => setNewType(v as SessionType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(SESSION_TYPE_LABELS).map(([v, l]) => (
                    <SelectItem key={v} value={v}>{l}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Duration (minutes)</Label>
              <Input
                type="number"
                value={newDuration}
                onChange={(e) => setNewDuration(e.target.value)}
                min={15}
                max={480}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowAddDialog(false)}>Cancel</Button>
            <Button onClick={addBlock} disabled={isSaving}>{isSaving ? 'Adding...' : 'Add Block'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
