'use client'

/**
 * Dialog shown after a study session ends.
 * User can rate confidence (1-5) and add optional notes before saving.
 */

import { useState } from 'react'
import { Star } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { formatMinutes } from '@/lib/utils'
import { cn } from '@/lib/utils'
import { MIN_CONFIDENCE_LEVEL, MAX_CONFIDENCE_LEVEL } from '@/constants/study'

interface PostSessionDialogProps {
  open: boolean
  durationMinutes: number
  topicId: string | null
  onSave: (confidence: number | null, notes: string) => Promise<void>
  onDiscard: () => void
}

export function PostSessionDialog({
  open,
  durationMinutes,
  topicId,
  onSave,
  onDiscard,
}: PostSessionDialogProps) {
  const [confidence, setConfidence] = useState<number | null>(null)
  const [notes, setNotes] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  async function handleSave() {
    setIsSaving(true)
    await onSave(confidence, notes)
    setIsSaving(false)
    setConfidence(null)
    setNotes('')
  }

  return (
    <Dialog open={open}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Session Complete</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Duration summary */}
          <div className="text-center py-2">
            <p className="text-3xl font-bold tabular-nums text-primary">
              {formatMinutes(durationMinutes)}
            </p>
            <p className="text-sm text-muted-foreground">studied</p>
          </div>

          {/* Confidence rating (only if a topic was selected) */}
          {topicId && (
            <div className="space-y-2">
              <Label>How well do you know this topic now?</Label>
              <div className="flex items-center gap-2">
                {Array.from({ length: MAX_CONFIDENCE_LEVEL }, (_, i) => i + MIN_CONFIDENCE_LEVEL).map(
                  (level) => (
                    <button
                      key={level}
                      onClick={() => setConfidence(confidence === level ? null : level)}
                      className="transition-transform active:scale-90"
                      aria-label={`Confidence level ${level}`}
                    >
                      <Star
                        className={cn(
                          'h-8 w-8 transition-colors',
                          confidence !== null && level <= confidence
                            ? 'fill-yellow-400 text-yellow-400'
                            : 'text-muted-foreground',
                        )}
                      />
                    </button>
                  ),
                )}
              </div>
            </div>
          )}

          {/* Notes */}
          <div className="space-y-1.5">
            <Label>Quick note (optional)</Label>
            <Textarea
              placeholder="What did you cover? Any tricky parts?"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onDiscard} disabled={isSaving}>
            Skip
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? 'Saving...' : 'Save Session'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
