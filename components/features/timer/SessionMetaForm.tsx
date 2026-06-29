'use client'

/**
 * Pre-session metadata form — section, topic, session type, and source.
 * Used in both Pomodoro and Stopwatch modes before starting.
 */

import { useEffect, useState } from 'react'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { createClient } from '@/lib/supabase/client'
import type { SessionType } from '@/types'

const SESSION_TYPES: { value: SessionType; label: string }[] = [
  { value: 'concept_learning', label: 'Concept Learning' },
  { value: 'practice', label: 'Practice' },
  { value: 'revision', label: 'Revision' },
  { value: 'mock_analysis', label: 'Mock Analysis' },
  { value: 'other', label: 'Other' },
]

interface Section {
  id: string
  name: string
}

interface Topic {
  id: string
  section_id: string
  name: string
}

interface SessionMetaFormProps {
  sectionId: string | null
  topicId: string | null
  sessionType: SessionType
  source: string
  onChange: (meta: {
    sectionId: string | null
    topicId: string | null
    sessionType: SessionType
    source: string
  }) => void
  disabled?: boolean
}

export function SessionMetaForm({
  sectionId,
  topicId,
  sessionType,
  source,
  onChange,
  disabled = false,
}: SessionMetaFormProps) {
  const [sections, setSections] = useState<Section[]>([])
  const [topics, setTopics] = useState<Topic[]>([])

  useEffect(() => {
    const supabase = createClient()
    supabase
      .from('sections')
      .select('id, name')
      .then(({ data }) => setSections(data ?? []))
  }, [])

  useEffect(() => {
    if (!sectionId) {
      setTopics([])
      return
    }
    const supabase = createClient()
    supabase
      .from('topics')
      .select('id, section_id, name')
      .eq('section_id', sectionId)
      .then(({ data }) => setTopics(data ?? []))
  }, [sectionId])

  function handleSectionChange(val: string) {
    onChange({ sectionId: val || null, topicId: null, sessionType, source })
  }

  function handleTopicChange(val: string) {
    onChange({ sectionId, topicId: val || null, sessionType, source })
  }

  function handleTypeChange(val: string) {
    onChange({ sectionId, topicId, sessionType: val as SessionType, source })
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        {/* Section */}
        <div className="space-y-1.5">
          <Label>Section</Label>
          <Select
            value={sectionId ?? ''}
            onValueChange={handleSectionChange}
            disabled={disabled}
          >
            <SelectTrigger>
              <SelectValue placeholder="Any section" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">Any section</SelectItem>
              {sections.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Session type */}
        <div className="space-y-1.5">
          <Label>Type</Label>
          <Select value={sessionType} onValueChange={handleTypeChange} disabled={disabled}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SESSION_TYPES.map((t) => (
                <SelectItem key={t.value} value={t.value}>
                  {t.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Topic — only shown if section is selected */}
      {sectionId && (
        <div className="space-y-1.5">
          <Label>Topic (optional)</Label>
          <Select
            value={topicId ?? ''}
            onValueChange={handleTopicChange}
            disabled={disabled}
          >
            <SelectTrigger>
              <SelectValue placeholder="All topics" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All topics</SelectItem>
              {topics.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {t.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Source */}
      <div className="space-y-1.5">
        <Label>Source (optional)</Label>
        <Input
          placeholder="e.g. Arun Sharma Ch.3, 2IIM YouTube"
          value={source}
          onChange={(e) => onChange({ sectionId, topicId, sessionType, source: e.target.value })}
          disabled={disabled}
        />
      </div>
    </div>
  )
}
