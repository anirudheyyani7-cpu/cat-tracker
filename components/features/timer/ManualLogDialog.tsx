'use client'

/**
 * Manual session log dialog — for sessions the user forgot to time.
 */

import { useState } from 'react'
import { CalendarDays } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { SessionMetaForm } from './SessionMetaForm'
import { createClient } from '@/lib/supabase/client'
import { useAttempt } from '@/hooks/useAttempt'
import { toast } from 'sonner'
import { todayUTC } from '@/lib/utils'
import type { SessionType } from '@/types'

interface ManualLogDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  userId: string
}

export function ManualLogDialog({ open, onOpenChange, userId }: ManualLogDialogProps) {
  const { activeAttempt } = useAttempt()
  const [date, setDate] = useState(todayUTC())
  const [duration, setDuration] = useState('')
  const [sectionId, setSectionId] = useState<string | null>(null)
  const [topicId, setTopicId] = useState<string | null>(null)
  const [sessionType, setSessionType] = useState<SessionType>('practice')
  const [source, setSource] = useState('')
  const [notes, setNotes] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  async function handleSave() {
    if (!activeAttempt) return
    const mins = parseInt(duration)
    if (!mins || mins < 1) {
      toast.error('Please enter a valid duration')
      return
    }

    setIsSaving(true)
    const supabase = createClient()
    const startedAt = new Date(`${date}T00:00:00Z`).toISOString()
    const endedAt = new Date(`${date}T00:00:00Z`).toISOString()

    const { error } = await supabase.from('study_sessions').insert({
      user_id: userId,
      attempt_id: activeAttempt.id,
      topic_id: topicId,
      session_type: sessionType,
      duration_minutes: mins,
      started_at: startedAt,
      ended_at: endedAt,
      source: source || null,
      notes: notes || null,
      was_timed: false,
    })

    if (error) {
      toast.error('Failed to save session')
    } else {
      toast.success(`${mins}m session logged`)
      onOpenChange(false)
      setDuration('')
      setNotes('')
      setSource('')
    }
    setIsSaving(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Log Past Session</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Date</Label>
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                max={todayUTC()}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Duration (minutes)</Label>
              <Input
                type="number"
                placeholder="45"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                min={1}
                max={480}
              />
            </div>
          </div>

          <SessionMetaForm
            sectionId={sectionId}
            topicId={topicId}
            sessionType={sessionType}
            source={source}
            onChange={(meta) => {
              setSectionId(meta.sectionId)
              setTopicId(meta.topicId)
              setSessionType(meta.sessionType)
              setSource(meta.source)
            }}
          />

          <div className="space-y-1.5">
            <Label>Notes (optional)</Label>
            <Textarea
              placeholder="What did you study?"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isSaving}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? 'Saving...' : 'Log Session'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
