'use client'

/**
 * Expandable topic card with status badge, confidence stars, and quick actions.
 */

import { useState } from 'react'
import { ChevronDown, ChevronUp, Star, BookOpen } from 'lucide-react'
import { Badge, topicStatusBadgeProps } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { relativeTime, formatMinutes } from '@/lib/utils'
import { cn } from '@/lib/utils'
import type { Topic, TopicProgress, TopicStatus } from '@/types'
import { MAX_CONFIDENCE_LEVEL, MIN_CONFIDENCE_LEVEL } from '@/constants/study'

const STATUSES: { value: TopicStatus; label: string }[] = [
  { value: 'not_started', label: 'Not Started' },
  { value: 'learning', label: 'Learning' },
  { value: 'practicing', label: 'Practicing' },
  { value: 'revision', label: 'Revision' },
  { value: 'confident', label: 'Confident' },
]

interface TopicCardProps {
  topic: Topic
  progress: TopicProgress | null
  totalMinutesStudied: number
  lastStudiedAt: string | null
  userId: string
  attemptId: string
  onUpdate: () => void
}

export function TopicCard({
  topic,
  progress,
  totalMinutesStudied,
  lastStudiedAt,
  userId,
  attemptId,
  onUpdate,
}: TopicCardProps) {
  const [expanded, setExpanded] = useState(false)
  const [notes, setNotes] = useState(progress?.notes ?? '')
  const [isSavingNotes, setIsSavingNotes] = useState(false)

  const status: TopicStatus = progress?.status ?? 'not_started'
  const confidence = progress?.confidence_level ?? 0
  const { variant, label } = topicStatusBadgeProps(status)

  async function updateStatus(newStatus: TopicStatus) {
    const supabase = createClient()
    const { error } = await supabase.from('topic_progress').upsert(
      {
        user_id: userId,
        attempt_id: attemptId,
        topic_id: topic.id,
        status: newStatus,
        confidence_level: confidence || 1,
        last_studied_at: progress?.last_studied_at ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,attempt_id,topic_id' },
    )
    if (error) {
      toast.error('Failed to update status')
    } else {
      toast.success('Status updated')
      onUpdate()
    }
  }

  async function updateConfidence(level: number) {
    const supabase = createClient()
    const { error } = await supabase.from('topic_progress').upsert(
      {
        user_id: userId,
        attempt_id: attemptId,
        topic_id: topic.id,
        status: status === 'not_started' ? 'learning' : status,
        confidence_level: level,
        last_studied_at: progress?.last_studied_at ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,attempt_id,topic_id' },
    )
    if (error) toast.error('Failed to update confidence')
    else onUpdate()
  }

  async function saveNotes() {
    setIsSavingNotes(true)
    const supabase = createClient()
    const { error } = await supabase.from('topic_progress').upsert(
      {
        user_id: userId,
        attempt_id: attemptId,
        topic_id: topic.id,
        status,
        confidence_level: confidence || 1,
        notes,
        last_studied_at: progress?.last_studied_at ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,attempt_id,topic_id' },
    )
    if (error) toast.error('Failed to save notes')
    else toast.success('Notes saved')
    setIsSavingNotes(false)
  }

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      {/* Header row */}
      <div className="flex items-center gap-3 p-4">
        <button
          onClick={() => setExpanded((e) => !e)}
          className="flex-1 flex items-center gap-3 text-left"
          aria-expanded={expanded}
        >
          {expanded ? (
            <ChevronUp className="h-4 w-4 text-muted-foreground shrink-0" />
          ) : (
            <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
          )}
          <span className="text-sm font-medium text-foreground">{topic.name}</span>
        </button>

        {/* Status badge (tap to change) */}
        <div onClick={(e) => e.stopPropagation()}>
          <Select value={status} onValueChange={(v) => updateStatus(v as TopicStatus)}>
            <SelectTrigger className="h-7 w-auto text-xs border-0 bg-transparent px-0 focus:ring-0">
              <Badge variant={variant}>{label}</Badge>
            </SelectTrigger>
            <SelectContent>
              {STATUSES.map((s) => {
                const { variant: v, label: l } = topicStatusBadgeProps(s.value)
                return (
                  <SelectItem key={s.value} value={s.value}>
                    <Badge variant={v}>{l}</Badge>
                  </SelectItem>
                )
              })}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Expanded content */}
      {expanded && (
        <div className="border-t border-border px-4 pb-4 pt-3 space-y-4">
          {/* Stats row */}
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            {totalMinutesStudied > 0 && (
              <span>{formatMinutes(totalMinutesStudied)} studied</span>
            )}
            {lastStudiedAt && (
              <span>Last studied {relativeTime(lastStudiedAt)}</span>
            )}
          </div>

          {/* Confidence stars */}
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-muted-foreground">Confidence</p>
            <div className="flex items-center gap-1">
              {Array.from({ length: MAX_CONFIDENCE_LEVEL }, (_, i) => i + MIN_CONFIDENCE_LEVEL).map(
                (level) => (
                  <button
                    key={level}
                    onClick={() => updateConfidence(level)}
                    aria-label={`Set confidence to ${level}`}
                  >
                    <Star
                      className={cn(
                        'h-6 w-6 transition-colors',
                        confidence >= level
                          ? 'fill-yellow-400 text-yellow-400'
                          : 'text-muted-foreground',
                      )}
                    />
                  </button>
                ),
              )}
            </div>
          </div>

          {/* Quick actions */}
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="secondary"
              className="flex-1 gap-1.5"
              onClick={() => (window.location.href = `/timer?section=${topic.section_id}&topic=${topic.id}`)}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Study Now
            </Button>
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-muted-foreground">Notes</p>
            <Textarea
              placeholder="Resources, tricky concepts, your tips..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
            <Button
              size="sm"
              variant="outline"
              onClick={saveNotes}
              disabled={isSavingNotes}
              className="w-full"
            >
              {isSavingNotes ? 'Saving...' : 'Save Notes'}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
