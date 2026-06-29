'use client'

/**
 * Multi-step mock test entry form.
 * Steps: Basic Info → Overall Scores → Section Scores → Notes → Save.
 * Supports partial saves — topic-wise breakdown is optional.
 */

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronLeft, ChevronRight, Check } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { useAttempt } from '@/hooks/useAttempt'
import { createClient } from '@/lib/supabase/client'

const PROVIDERS = ['IMS', 'TIME', 'Career Launcher', 'Unacademy', 'AIMCAT', '2IIM', 'Other']

const STEPS = ['Info', 'Overall', 'Sections', 'Notes']

interface SectionScore {
  section_id: string
  section_name: string
  questions_attempted: number
  questions_correct: number
  questions_wrong: number
  questions_skipped: number
  time_spent_minutes: number
  score: number | null
  percentile: number | null
}

export default function NewMockPage() {
  const router = useRouter()
  const { activeAttempt } = useAttempt()
  const [step, setStep] = useState(0)
  const [isSaving, setIsSaving] = useState(false)

  // Step 1 — Info
  const [testName, setTestName] = useState('')
  const [testDate, setTestDate] = useState(new Date().toISOString().split('T')[0])
  const [provider, setProvider] = useState('')
  const [customProvider, setCustomProvider] = useState('')

  // Step 2 — Overall
  const [attempted, setAttempted] = useState('')
  const [correct, setCorrect] = useState('')
  const [wrong, setWrong] = useState('')
  const [skipped, setSkipped] = useState('')
  const [totalTime, setTotalTime] = useState('120')
  const [overallScore, setOverallScore] = useState('')
  const [overallPercentile, setOverallPercentile] = useState('')

  // Step 3 — Section scores (VARC, DILR, QA)
  const [sectionScores, setSectionScores] = useState<SectionScore[]>([])
  const [sectionNames] = useState(['VARC', 'DILR', 'QA'])
  const [sectionsLoaded, setSectionsLoaded] = useState(false)

  // Step 4 — Notes
  const [notes, setNotes] = useState('')

  async function loadSections() {
    if (sectionsLoaded) return
    const supabase = createClient()
    const { data } = await supabase.from('sections').select('id, name').order('name')
    if (data) {
      setSectionScores(
        data.map((s: { id: string; name: string }) => ({
          section_id: s.id,
          section_name: s.name,
          questions_attempted: 0,
          questions_correct: 0,
          questions_wrong: 0,
          questions_skipped: 0,
          time_spent_minutes: 0,
          score: null,
          percentile: null,
        })),
      )
      setSectionsLoaded(true)
    }
  }

  function updateSection(index: number, field: keyof SectionScore, value: string | number | null) {
    setSectionScores((prev) => {
      const next = [...prev]
      next[index] = { ...next[index], [field]: value }
      return next
    })
  }

  async function handleSave() {
    if (!activeAttempt) {
      toast.error('No active attempt selected')
      return
    }
    if (!testName) {
      toast.error('Test name is required')
      return
    }

    setIsSaving(true)
    const supabase = createClient()
    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) return

    const { data: mock, error } = await supabase
      .from('mock_tests')
      .insert({
        user_id: userData.user.id,
        attempt_id: activeAttempt.id,
        test_name: testName,
        test_date: testDate,
        test_provider: provider === 'Other' ? customProvider : provider || null,
        total_questions_attempted: parseInt(attempted) || 0,
        total_questions_correct: parseInt(correct) || 0,
        total_questions_wrong: parseInt(wrong) || 0,
        total_questions_skipped: parseInt(skipped) || 0,
        total_time_minutes: parseInt(totalTime) || 120,
        overall_score: overallScore ? parseFloat(overallScore) : null,
        overall_percentile: overallPercentile ? parseFloat(overallPercentile) : null,
        notes: notes || null,
      })
      .select()
      .single()

    if (error || !mock) {
      toast.error('Failed to save mock')
      setIsSaving(false)
      return
    }

    // Save section scores
    const validSectionScores = sectionScores.filter((s) => s.questions_attempted > 0)
    if (validSectionScores.length > 0) {
      const { error: scoreError } = await supabase.from('mock_section_scores').insert(
        validSectionScores.map((s) => ({
          mock_test_id: mock.id,
          section_id: s.section_id,
          questions_attempted: s.questions_attempted,
          questions_correct: s.questions_correct,
          questions_wrong: s.questions_wrong,
          questions_skipped: s.questions_skipped,
          time_spent_minutes: s.time_spent_minutes,
          score: s.score,
          percentile: s.percentile,
          accuracy_percentage:
            s.questions_attempted > 0
              ? (s.questions_correct / s.questions_attempted) * 100
              : 0,
        })),
      )
      if (scoreError) toast.error('Saved mock but section scores failed')
    }

    toast.success('Mock test saved!')
    router.push(`/mocks/${mock.id}`)
  }

  function nextStep() {
    if (step === 2 && !sectionsLoaded) loadSections()
    setStep((s) => Math.min(s + 1, STEPS.length - 1))
  }

  function prevStep() {
    setStep((s) => Math.max(s - 1, 0))
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon-sm" onClick={() => router.back()}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-xl font-bold text-foreground">Log Mock Test</h1>
      </div>

      {/* Step indicator */}
      <div className="flex items-center gap-1">
        {STEPS.map((label, i) => (
          <div key={label} className="flex items-center gap-1 flex-1">
            <div className={`flex items-center justify-center h-7 w-7 rounded-full text-xs font-bold transition-colors ${
              i < step ? 'bg-success text-white' : i === step ? 'bg-primary text-white' : 'bg-secondary text-muted-foreground'
            }`}>
              {i < step ? <Check className="h-3.5 w-3.5" /> : i + 1}
            </div>
            {i < STEPS.length - 1 && (
              <div className={`flex-1 h-px ${i < step ? 'bg-success' : 'bg-secondary'}`} />
            )}
          </div>
        ))}
      </div>

      {/* Step content */}
      <div className="space-y-4">
        {/* Step 0: Info */}
        {step === 0 && (
          <>
            <div className="space-y-1.5">
              <Label>Test Name *</Label>
              <Input
                placeholder="e.g. IMS Mock 5, AIMCAT 2026-01"
                value={testName}
                onChange={(e) => setTestName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Date</Label>
              <Input
                type="date"
                value={testDate}
                onChange={(e) => setTestDate(e.target.value)}
                max={new Date().toISOString().split('T')[0]}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Provider</Label>
              <Select value={provider} onValueChange={setProvider}>
                <SelectTrigger>
                  <SelectValue placeholder="Select provider" />
                </SelectTrigger>
                <SelectContent>
                  {PROVIDERS.map((p) => (
                    <SelectItem key={p} value={p}>{p}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {provider === 'Other' && (
                <Input
                  placeholder="Provider name"
                  value={customProvider}
                  onChange={(e) => setCustomProvider(e.target.value)}
                  className="mt-2"
                />
              )}
            </div>
          </>
        )}

        {/* Step 1: Overall */}
        {step === 1 && (
          <>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Attempted', val: attempted, set: setAttempted },
                { label: 'Correct', val: correct, set: setCorrect },
                { label: 'Wrong', val: wrong, set: setWrong },
                { label: 'Skipped', val: skipped, set: setSkipped },
              ].map(({ label, val, set }) => (
                <div key={label} className="space-y-1.5">
                  <Label>{label}</Label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={val}
                    onChange={(e) => set(e.target.value)}
                    min={0}
                  />
                </div>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Duration (min)</Label>
                <Input type="number" value={totalTime} onChange={(e) => setTotalTime(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Score</Label>
                <Input type="number" placeholder="Optional" value={overallScore} onChange={(e) => setOverallScore(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Percentile</Label>
                <Input type="number" placeholder="Optional" value={overallPercentile} onChange={(e) => setOverallPercentile(e.target.value)} min={0} max={100} step={0.01} />
              </div>
            </div>
          </>
        )}

        {/* Step 2: Sections */}
        {step === 2 && (
          <div className="space-y-3">
            {sectionScores.map((s, idx) => (
              <div key={s.section_id} className="rounded-xl border border-border bg-card p-4 space-y-3">
                <h3 className="font-semibold text-sm text-foreground">{s.section_name}</h3>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: 'Attempted', field: 'questions_attempted' as const },
                    { label: 'Correct', field: 'questions_correct' as const },
                    { label: 'Wrong', field: 'questions_wrong' as const },
                    { label: 'Skipped', field: 'questions_skipped' as const },
                  ].map(({ label, field }) => (
                    <div key={field} className="space-y-1">
                      <Label className="text-xs">{label}</Label>
                      <Input
                        type="number"
                        placeholder="0"
                        value={s[field] || ''}
                        onChange={(e) => updateSection(idx, field, parseInt(e.target.value) || 0)}
                        className="h-9 text-sm"
                      />
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <Label className="text-xs">Time (min)</Label>
                    <Input
                      type="number"
                      value={s.time_spent_minutes || ''}
                      onChange={(e) => updateSection(idx, 'time_spent_minutes', parseInt(e.target.value) || 0)}
                      className="h-9 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Score</Label>
                    <Input
                      type="number"
                      placeholder="—"
                      value={s.score ?? ''}
                      onChange={(e) => updateSection(idx, 'score', e.target.value ? parseFloat(e.target.value) : null)}
                      className="h-9 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">%ile</Label>
                    <Input
                      type="number"
                      placeholder="—"
                      value={s.percentile ?? ''}
                      onChange={(e) => updateSection(idx, 'percentile', e.target.value ? parseFloat(e.target.value) : null)}
                      className="h-9 text-sm"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Step 3: Notes */}
        {step === 3 && (
          <div className="space-y-1.5">
            <Label>Reflections</Label>
            <Textarea
              placeholder="What went well? What went wrong? Any silly mistakes? Topics to revisit?"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={8}
            />
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="flex gap-3">
        {step > 0 && (
          <Button variant="outline" onClick={prevStep} className="flex-1">
            <ChevronLeft className="h-4 w-4 mr-1" />
            Back
          </Button>
        )}
        {step < STEPS.length - 1 ? (
          <Button onClick={nextStep} className="flex-1" disabled={step === 0 && !testName}>
            Next
            <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        ) : (
          <Button onClick={handleSave} disabled={isSaving} className="flex-1">
            {isSaving ? 'Saving...' : 'Save Mock'}
          </Button>
        )}
      </div>
    </div>
  )
}
