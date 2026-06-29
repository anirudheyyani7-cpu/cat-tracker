/**
 * POST /api/push/send
 * Sends a push notification to a specific user.
 * Called by Vercel Cron jobs for scheduled reminders.
 * Requires CRON_SECRET header for authorization.
 */

import { NextResponse, type NextRequest } from 'next/server'
import webpush from 'web-push'
import { createAdminClient } from '@/lib/supabase/server'

/** Configure VAPID lazily inside the handler to avoid build-time crashes. */
function initVapid() {
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT!,
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!,
  )
}

export async function POST(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body: { user_id: string; title: string; body: string; url?: string } = await request.json()
  const { user_id, title, body: notifBody, url = '/' } = body

  if (!user_id || !title || !notifBody) {
    return NextResponse.json({ error: 'user_id, title, body are required' }, { status: 400 })
  }

  initVapid()

  const supabase = createAdminClient()
  const { data: subscriptions } = await supabase
    .from('push_subscriptions')
    .select('*')
    .eq('user_id', user_id)

  if (!subscriptions?.length) {
    return NextResponse.json({ sent: 0 })
  }

  const results = await Promise.allSettled(
    subscriptions.map(async (sub: { endpoint: string; p256dh_key: string; auth_key: string }) => {
      const pushSubscription = {
        endpoint: sub.endpoint,
        keys: { p256dh: sub.p256dh_key, auth: sub.auth_key },
      }
      await webpush.sendNotification(
        pushSubscription,
        JSON.stringify({ title, body: notifBody, url }),
      )
    }),
  )

  const sent = results.filter((r) => r.status === 'fulfilled').length
  const failed = results.filter((r) => r.status === 'rejected').length

  if (failed > 0) {
    const failedIndices = results
      .map((r, i) => (r.status === 'rejected' ? i : -1))
      .filter((i) => i >= 0)
    for (const idx of failedIndices) {
      await supabase
        .from('push_subscriptions')
        .delete()
        .eq('endpoint', subscriptions[idx].endpoint)
    }
  }

  return NextResponse.json({ sent, failed })
}
