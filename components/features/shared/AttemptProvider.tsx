'use client'

/**
 * Provides the active CAT attempt to the entire app tree.
 * Must wrap all authenticated pages. Fetches user's attempts from Supabase
 * and restores the last-selected attempt from localStorage.
 */

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { AttemptContext } from '@/hooks/useAttempt'
import type { Attempt } from '@/types'
import { toast } from 'sonner'

const ACTIVE_ATTEMPT_KEY = 'catalyse_active_attempt_id'

interface AttemptProviderProps {
  userId: string
  children: React.ReactNode
}

export function AttemptProvider({ userId, children }: AttemptProviderProps) {
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [activeAttempt, setActiveAttemptState] = useState<Attempt | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('attempts')
        .select('*')
        .eq('user_id', userId)
        .order('exam_date', { ascending: true })

      if (error) {
        toast.error('Failed to load attempts')
        setIsLoading(false)
        return
      }

      const list: Attempt[] = data || []
      setAttempts(list)

      const savedId = localStorage.getItem(ACTIVE_ATTEMPT_KEY)
      const saved = list.find((a) => a.id === savedId)
      const active = saved || list.find((a) => a.is_active) || list[0] || null

      setActiveAttemptState(active)
      setIsLoading(false)
    }

    load()
  }, [userId])

  const setActiveAttempt = useCallback((attempt: Attempt) => {
    setActiveAttemptState(attempt)
    localStorage.setItem(ACTIVE_ATTEMPT_KEY, attempt.id)
  }, [])

  return (
    <AttemptContext.Provider value={{ activeAttempt, attempts, setActiveAttempt, isLoading }}>
      {children}
    </AttemptContext.Provider>
  )
}
