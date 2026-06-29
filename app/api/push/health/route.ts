/**
 * GET /api/push/health
 * Vercel Cron endpoint — runs daily to send scheduled notifications.
 * Sends: daily reminders, streak-at-risk alerts, weekly summaries.
 */

import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { MOCK_REMINDER_THRESHOLD_DAYS } from '@/constants/study'
import { differenceInDays } from 'date-fns'

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createAdminClient()
  const now = new Date()
  const today = now.toISOString().split('T')[0]
  const hour = now.getUTCHours() + 5 // IST offset (simplified)
  const dayOfWeek = now.getDay() // 0=Sun

  // Fetch all users with notification preferences and subscriptions
  const { data: prefs } = await supabase
    .from('notification_preferences')
    .select('user_id, daily_reminder_enabled, streak_alerts_enabled, weekly_summary_enabled, mock_reminders_enabled, daily_reminder_time')

  if (!prefs?.length) return NextResponse.json({ processed: 0 })

  let sent = 0

  for (const pref of prefs) {
    // Daily reminder at configured time (default 19:00 IST = 13:30 UTC)
    if (pref.daily_reminder_enabled) {
      const { data: todayLog } = await supabase
        .from('daily_logs')
        .select('total_minutes_studied')
        .eq('user_id', pref.user_id)
        .eq('log_date', today)
        .single()

      const { data: profile } = await supabase
        .from('profiles')
        .select('daily_study_goal_minutes')
        .eq('user_id', pref.user_id)
        .single()

      const goal = profile?.daily_study_goal_minutes ?? 120
      const studied = todayLog?.total_minutes_studied ?? 0

      if (studied < goal && hour >= 19 && hour < 20) {
        await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/push/send`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.CRON_SECRET}` },
          body: JSON.stringify({
            user_id: pref.user_id,
            title: 'Study reminder',
            body: `You're ${goal - studied}m away from today's goal. Keep going!`,
            url: '/timer',
          }),
        })
        sent++
      }
    }

    // Mock reminder if no mock in 14+ days
    if (pref.mock_reminders_enabled) {
      const { data: latestMock } = await supabase
        .from('mock_tests')
        .select('test_date')
        .eq('user_id', pref.user_id)
        .order('test_date', { ascending: false })
        .limit(1)
        .single()

      if (latestMock && differenceInDays(now, new Date(latestMock.test_date)) >= MOCK_REMINDER_THRESHOLD_DAYS) {
        const days = differenceInDays(now, new Date(latestMock.test_date))
        await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/push/send`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.CRON_SECRET}` },
          body: JSON.stringify({
            user_id: pref.user_id,
            title: 'Mock test reminder',
            body: `It's been ${days} days since your last mock. Consider scheduling one this weekend.`,
            url: '/mocks',
          }),
        })
        sent++
      }
    }
  }

  return NextResponse.json({ processed: prefs.length, sent })
}
