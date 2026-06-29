'use client'

/**
 * Study Timer page — Pomodoro and Stopwatch modes with auto-log on completion.
 * Timer state persists in localStorage across page navigations.
 */

import { useState, useEffect } from 'react'
import { Play, Pause, SquareIcon, SkipForward, ClipboardList } from 'lucide-react'
import { toast } from 'sonner'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { TimerDisplay } from '@/components/features/timer/TimerDisplay'
import { SessionMetaForm } from '@/components/features/timer/SessionMetaForm'
import { PostSessionDialog } from '@/components/features/timer/PostSessionDialog'
import { ManualLogDialog } from '@/components/features/timer/ManualLogDialog'
import { useTimer } from '@/hooks/useTimer'
import { useAttempt } from '@/hooks/useAttempt'
import { createClient } from '@/lib/supabase/client'
import type { SessionType } from '@/types'

export default function TimerPage() {
  const { state, startTimer, pauseTimer, resetTimer, advancePhase, updateSessionMeta } = useTimer()
  const { activeAttempt } = useAttempt()
  const [userId, setUserId] = useState<string | null>(null)
  const [showPostSession, setShowPostSession] = useState(false)
  const [showManualLog, setShowManualLog] = useState(false)
  const [completedDuration, setCompletedDuration] = useState(0)

  // Get current user
  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => setUserId(data.user?.id ?? null))
  }, [])

  // Detect when Pomodoro work phase completes
  useEffect(() => {
    if (state.mode === 'pomodoro' && state.phase === 'work' && state.seconds_remaining === 0) {
      handleSessionComplete()
    }
    // Stopwatch doesn't auto-complete — user stops manually
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.seconds_remaining, state.phase, state.mode])

  function handleSessionComplete() {
    const duration =
      state.mode === 'pomodoro'
        ? 25 // default pomodoro work time
        : Math.floor((Date.now() - new Date(state.started_at!).getTime()) / 60000)
    setCompletedDuration(Math.max(1, duration))
    pauseTimer()
    setShowPostSession(true)
  }

  async function saveSession(confidence: number | null, notes: string) {
    if (!userId || !activeAttempt) {
      toast.error('Could not save — please refresh')
      return
    }

    const supabase = createClient()
    const endedAt = new Date().toISOString()
    const startedAt = state.started_at ?? endedAt

    const { error: sessionError } = await supabase.from('study_sessions').insert({
      user_id: userId,
      attempt_id: activeAttempt.id,
      topic_id: state.session_topic_id,
      session_type: state.session_type,
      duration_minutes: completedDuration,
      started_at: startedAt,
      ended_at: endedAt,
      source: state.session_source || null,
      notes: notes || null,
      was_timed: true,
    })

    if (sessionError) {
      toast.error('Failed to save session')
      return
    }

    // Update topic confidence if rated
    if (confidence && state.session_topic_id) {
      await supabase
        .from('topic_progress')
        .upsert(
          {
            user_id: userId,
            attempt_id: activeAttempt.id,
            topic_id: state.session_topic_id,
            confidence_level: confidence,
            last_studied_at: endedAt,
            updated_at: endedAt,
          },
          { onConflict: 'user_id,attempt_id,topic_id' },
        )
    }

    // Update daily log
    const today = new Date().toISOString().split('T')[0]
    await supabase.rpc('upsert_daily_log', {
      p_user_id: userId,
      p_log_date: today,
      p_minutes: completedDuration,
    })

    toast.success(`${completedDuration}m session saved`)
    setShowPostSession(false)

    if (state.mode === 'pomodoro') {
      advancePhase()
    } else {
      resetTimer()
    }
  }

  function handleStop() {
    if (!state.is_running && state.phase === 'idle') return
    handleSessionComplete()
  }

  const isRunning = state.is_running
  const isIdle = state.phase === 'idle'

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-foreground">Study Timer</h1>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowManualLog(true)}
          className="gap-1.5 text-muted-foreground"
        >
          <ClipboardList className="h-4 w-4" />
          Log Past
        </Button>
      </div>

      {/* Mode selector */}
      <Tabs
        value={state.mode}
        onValueChange={(v) => {
          updateSessionMeta({ mode: v as 'pomodoro' | 'stopwatch' })
          resetTimer()
        }}
      >
        <TabsList className="w-full">
          <TabsTrigger value="pomodoro" className="flex-1">Pomodoro</TabsTrigger>
          <TabsTrigger value="stopwatch" className="flex-1">Stopwatch</TabsTrigger>
        </TabsList>

        <TabsContent value="pomodoro">
          <TimerDisplay
            mode="pomodoro"
            phase={state.phase}
            secondsRemaining={state.seconds_remaining}
            pomodoroCount={state.pomodoro_count}
          />
        </TabsContent>

        <TabsContent value="stopwatch">
          <TimerDisplay
            mode="stopwatch"
            phase="work"
            secondsRemaining={state.seconds_remaining}
            pomodoroCount={0}
          />
        </TabsContent>
      </Tabs>

      {/* Controls */}
      <div className="flex items-center justify-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => resetTimer()}
          disabled={isIdle}
          className="h-12 w-12"
        >
          <SquareIcon className="h-5 w-5" />
        </Button>

        <Button
          size="lg"
          className="h-16 w-16 rounded-full text-lg"
          onClick={isRunning ? pauseTimer : startTimer}
        >
          {isRunning ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6 fill-current" />}
        </Button>

        {state.mode === 'pomodoro' ? (
          <Button
            variant="ghost"
            size="icon"
            onClick={handleStop}
            disabled={isIdle}
            className="h-12 w-12"
          >
            <SkipForward className="h-5 w-5" />
          </Button>
        ) : (
          <Button
            variant="ghost"
            size="icon"
            onClick={handleStop}
            disabled={isIdle}
            className="h-12 w-12"
          >
            <SquareIcon className="h-5 w-5 text-danger" />
          </Button>
        )}
      </div>

      {/* Session metadata form */}
      <div className="bg-card rounded-xl border border-border p-4">
        <h2 className="text-sm font-semibold mb-3">Session Details</h2>
        <SessionMetaForm
          sectionId={state.session_section_id}
          topicId={state.session_topic_id}
          sessionType={state.session_type}
          source={state.session_source}
          onChange={(meta) =>
            updateSessionMeta({
              session_section_id: meta.sectionId,
              session_topic_id: meta.topicId,
              session_type: meta.sessionType,
              session_source: meta.source,
            })
          }
          disabled={isRunning}
        />
      </div>

      {/* Post-session dialog */}
      <PostSessionDialog
        open={showPostSession}
        durationMinutes={completedDuration}
        topicId={state.session_topic_id}
        onSave={saveSession}
        onDiscard={() => {
          setShowPostSession(false)
          if (state.mode === 'pomodoro') advancePhase()
          else resetTimer()
        }}
      />

      {/* Manual log dialog */}
      {userId && (
        <ManualLogDialog
          open={showManualLog}
          onOpenChange={setShowManualLog}
          userId={userId}
        />
      )}
    </div>
  )
}
