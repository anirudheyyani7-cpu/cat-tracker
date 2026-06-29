'use client'

/**
 * Provides the currently active CAT attempt across the app.
 * All data queries use this attempt ID to filter results,
 * preventing cross-contamination between CAT 2026 and CAT 2027 data.
 */

import { createContext, useContext } from 'react'
import type { Attempt } from '@/types'

export interface AttemptContextValue {
  activeAttempt: Attempt | null
  attempts: Attempt[]
  setActiveAttempt: (attempt: Attempt) => void
  isLoading: boolean
}

export const AttemptContext = createContext<AttemptContextValue>({
  activeAttempt: null,
  attempts: [],
  setActiveAttempt: () => {},
  isLoading: true,
})

/** Hook to read and switch the active CAT attempt. */
export function useAttempt() {
  const context = useContext(AttemptContext)
  if (!context) {
    throw new Error('useAttempt must be used within AttemptProvider')
  }
  return context
}
