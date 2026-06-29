/**
 * GET /api/nudge?attempt_id=...&refresh=1
 *
 * Returns a cached 1-2 sentence AI coaching nudge for the user's current prep state.
 * Calls Claude (claude-sonnet-4-6) at most once per 24 hours per user/attempt.
 * On cache hit, returns the stored nudge without an API call.
 */

import { NextResponse, type NextRequest } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { createClient } from '@/lib/supabase/server'
import { AI_NUDGE_CACHE_HOURS, NEGLECTED_TOPIC_THRESHOLD_DAYS, NUDGE_SESSION_LOOKBACK_DAYS, NUDGE_RECENT_MOCK_COUNT } from '@/constants/study'
import { differenceInHours, differenceInDays, subDays } from 'date-fns'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const attemptId = request.nextUrl.searchParams.get('attempt_id')
  const forceRefresh = request.nextUrl.searchParams.get('refresh') === '1'

  if (!attemptId) {
    return NextResponse.json({ error: 'attempt_id is required' }, { status: 400 })
  }

  // Check cache
  if (!forceRefresh) {
    const { data: cached } = await supabase
      .from('nudges')
      .select('nudge_text, generated_at')
      .eq('user_id', user.id)
      .eq('attempt_id', attemptId)
      .order('generated_at', { ascending: false })
      .limit(1)
      .single()

    if (cached && differenceInHours(new Date(), new Date(cached.generated_at)) < AI_NUDGE_CACHE_HOURS) {
      return NextResponse.json({ nudge_text: cached.nudge_text, cached: true })
    }
  }

  // Gather user context for Claude prompt
  const lookbackDate = subDays(new Date(), NUDGE_SESSION_LOOKBACK_DAYS).toISOString()

  const [
    { data: sessions },
    { data: mocks },
    { data: progress },
    { data: sections },
  ] = await Promise.all([
    supabase
      .from('study_sessions')
      .select('session_type, duration_minutes, started_at, topic_id')
      .eq('user_id', user.id)
      .eq('attempt_id', attemptId)
      .gte('started_at', lookbackDate),
    supabase
      .from('mock_tests')
      .select('test_name, test_date, overall_percentile, overall_score')
      .eq('user_id', user.id)
      .eq('attempt_id', attemptId)
      .order('test_date', { ascending: false })
      .limit(NUDGE_RECENT_MOCK_COUNT),
    supabase
      .from('topic_progress')
      .select('topic_id, status, confidence_level, last_studied_at')
      .eq('user_id', user.id)
      .eq('attempt_id', attemptId),
    supabase.from('sections').select('id, name'),
  ])

  // Compute section time distribution from sessions
  const sectionMinutes: Record<string, number> = {}
  const totalMinutes = (sessions ?? []).reduce((sum: number, s: { duration_minutes: number }) => sum + s.duration_minutes, 0)
  // (Simplified — would need topic→section join for full accuracy)

  // Neglected topics (not studied in 14+ days, not confident)
  const neglectedTopics = (progress ?? []).filter(
    (p: { status: string; last_studied_at: string | null }) =>
      p.status !== 'confident' &&
      p.last_studied_at &&
      differenceInDays(new Date(), new Date(p.last_studied_at)) >= NEGLECTED_TOPIC_THRESHOLD_DAYS,
  ).length

  // Topics at "not_started" (pure ratio)
  const notStarted = (progress ?? []).filter((p: { status: string }) => p.status === 'not_started').length

  const prompt = `You are a supportive CAT (MBA entrance exam) prep coach. Give exactly 1-2 sentences of specific, actionable coaching advice based on the data below.

Tone: warm, direct, non-preachy. Focus on what to do next, not what's wrong.

Student data (last ${NUDGE_SESSION_LOOKBACK_DAYS} days):
- Total study time: ${Math.round(totalMinutes / 60 * 10) / 10} hours
- Sessions logged: ${(sessions ?? []).length}
- Neglected topics (not studied in 14+ days): ${neglectedTopics}
- Topics not yet started: ${notStarted}
- Recent mocks: ${(mocks ?? []).map((m: { test_name: string; overall_percentile: number | null }) => `${m.test_name} (${m.overall_percentile != null ? m.overall_percentile.toFixed(1) + ' %ile' : 'no percentile'})`).join(', ') || 'none'}

Rules:
- If mocks are improving, acknowledge it briefly and suggest where to focus next.
- If neglected topics exist, mention the risk and suggest a specific fix.
- If study time is low this week, encourage a realistic next step (not a lecture).
- Keep it to 1-2 sentences maximum. Be specific.`

  let nudgeText: string

  try {
    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 120,
      messages: [{ role: 'user', content: prompt }],
    })
    nudgeText = (message.content[0] as { type: string; text: string }).text.trim()
  } catch (err) {
    console.error('Claude API error:', err)
    return NextResponse.json({ error: 'AI service unavailable' }, { status: 503 })
  }

  // Cache in Supabase
  await supabase.from('nudges').insert({
    user_id: user.id,
    attempt_id: attemptId,
    nudge_text: nudgeText,
    generated_at: new Date().toISOString(),
  })

  return NextResponse.json({ nudge_text: nudgeText, cached: false })
}
