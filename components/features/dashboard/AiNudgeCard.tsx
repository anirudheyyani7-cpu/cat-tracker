'use client'

/**
 * AI-powered daily study nudge card.
 * Displays a cached 1-2 sentence coaching suggestion from Claude.
 * Refreshes once per day (cache stored in Supabase).
 */

import { useEffect, useState } from 'react'
import { Sparkles, RefreshCw } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'

interface AiNudgeCardProps {
  attemptId: string
}

export function AiNudgeCard({ attemptId }: AiNudgeCardProps) {
  const [nudge, setNudge] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)

  async function fetchNudge(forceRefresh = false) {
    try {
      const url = `/api/nudge?attempt_id=${attemptId}${forceRefresh ? '&refresh=1' : ''}`
      const res = await fetch(url)
      if (!res.ok) throw new Error('Failed to load nudge')
      const data: { nudge_text: string } = await res.json()
      setNudge(data.nudge_text)
    } catch {
      setNudge(null)
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }

  useEffect(() => {
    fetchNudge()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attemptId])

  async function handleRefresh() {
    setIsRefreshing(true)
    await fetchNudge(true)
    toast.success('Nudge refreshed')
  }

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-4">
          <Skeleton className="h-4 w-24 mb-2" />
          <Skeleton className="h-3 w-full mb-1.5" />
          <Skeleton className="h-3 w-3/4" />
        </CardContent>
      </Card>
    )
  }

  if (!nudge) return null

  return (
    <Card className="border-primary/30 bg-primary/5">
      <CardContent className="py-4">
        <div className="flex items-start gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/20 shrink-0 mt-0.5">
            <Sparkles className="h-4 w-4 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-1">
              <p className="text-xs font-semibold text-primary uppercase tracking-wide">
                Coach Nudge
              </p>
              <button
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Refresh nudge"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              </button>
            </div>
            <p className="text-sm text-foreground leading-relaxed">{nudge}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
