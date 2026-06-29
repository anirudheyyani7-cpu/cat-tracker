'use client'

/**
 * Global timer state hook backed by localStorage.
 * The timer persists across page navigations — an in-progress
 * pomodoro won't be lost if the user checks the syllabus page.
 */

import { useState, useEffect, useCallback, useRef } from 'react'
import type { TimerState, SessionType } from '@/types'
import {
  POMODORO_DEFAULT_WORK_MINUTES,
  POMODORO_DEFAULT_SHORT_BREAK_MINUTES,
  POMODORO_DEFAULT_LONG_BREAK_MINUTES,
  POMODORO_CYCLES_BEFORE_LONG_BREAK,
  TIMER_SAVE_INTERVAL_MS,
} from '@/constants/timer'

const TIMER_STORAGE_KEY = 'catalyse_timer_state'

function buildInitialState(): TimerState {
  return {
    mode: 'pomodoro',
    phase: 'idle',
    seconds_remaining: POMODORO_DEFAULT_WORK_MINUTES * 60,
    is_running: false,
    pomodoro_count: 0,
    session_topic_id: null,
    session_section_id: null,
    session_type: 'practice',
    session_source: '',
    started_at: null,
  }
}

export function useTimer() {
  const [state, setState] = useState<TimerState>(buildInitialState)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const saveIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Restore persisted timer on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(TIMER_STORAGE_KEY)
      if (saved) {
        const parsed: TimerState = JSON.parse(saved)
        // Recalculate remaining time if timer was running when app was closed
        if (parsed.is_running && parsed.started_at) {
          const elapsedSeconds = Math.floor(
            (Date.now() - new Date(parsed.started_at).getTime()) / 1000,
          )
          const newRemaining = Math.max(0, parsed.seconds_remaining - elapsedSeconds)
          setState({ ...parsed, seconds_remaining: newRemaining })
        } else {
          setState(parsed)
        }
      }
    } catch {
      // Corrupted storage — start fresh
    }
  }, [])

  // Persist state to localStorage periodically
  useEffect(() => {
    saveIntervalRef.current = setInterval(() => {
      localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(state))
    }, TIMER_SAVE_INTERVAL_MS)
    return () => {
      if (saveIntervalRef.current) clearInterval(saveIntervalRef.current)
    }
  }, [state])

  // Countdown tick
  useEffect(() => {
    if (state.is_running && state.seconds_remaining > 0) {
      intervalRef.current = setInterval(() => {
        setState((prev) => ({
          ...prev,
          seconds_remaining: prev.seconds_remaining - 1,
        }))
      }, 1000)
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [state.is_running, state.seconds_remaining])

  const startTimer = useCallback(() => {
    setState((prev) => ({
      ...prev,
      is_running: true,
      phase: prev.phase === 'idle' ? 'work' : prev.phase,
      started_at: new Date().toISOString(),
    }))
  }, [])

  const pauseTimer = useCallback(() => {
    setState((prev) => ({ ...prev, is_running: false }))
  }, [])

  const resetTimer = useCallback((workMinutes = POMODORO_DEFAULT_WORK_MINUTES) => {
    if (intervalRef.current) clearInterval(intervalRef.current)
    setState({
      ...buildInitialState(),
      seconds_remaining: workMinutes * 60,
    })
    localStorage.removeItem(TIMER_STORAGE_KEY)
  }, [])

  const advancePhase = useCallback(() => {
    setState((prev) => {
      const nextCount =
        prev.phase === 'work' ? prev.pomodoro_count + 1 : prev.pomodoro_count
      const isLongBreak = nextCount % POMODORO_CYCLES_BEFORE_LONG_BREAK === 0 && prev.phase === 'work'
      const nextPhase =
        prev.phase === 'work'
          ? isLongBreak
            ? 'long_break'
            : 'short_break'
          : 'work'
      const nextSeconds =
        nextPhase === 'work'
          ? POMODORO_DEFAULT_WORK_MINUTES * 60
          : nextPhase === 'long_break'
            ? POMODORO_DEFAULT_LONG_BREAK_MINUTES * 60
            : POMODORO_DEFAULT_SHORT_BREAK_MINUTES * 60

      return {
        ...prev,
        phase: nextPhase,
        seconds_remaining: nextSeconds,
        pomodoro_count: nextCount,
        is_running: false,
        started_at: null,
      }
    })
  }, [])

  const updateSessionMeta = useCallback(
    (meta: Partial<Pick<TimerState, 'session_topic_id' | 'session_section_id' | 'session_type' | 'session_source' | 'mode'>>) => {
      setState((prev) => ({ ...prev, ...meta }))
    },
    [],
  )

  return {
    state,
    startTimer,
    pauseTimer,
    resetTimer,
    advancePhase,
    updateSessionMeta,
  }
}
