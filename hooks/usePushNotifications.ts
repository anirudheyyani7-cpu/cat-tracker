'use client'

/**
 * Hook for managing Web Push notification subscriptions on iOS PWA.
 *
 * iOS PWA push workflow:
 * 1. App must be installed via "Add to Home Screen" in Safari
 * 2. Permission must be triggered by a user gesture (button tap)
 * 3. We check for standalone mode before prompting
 */

import { useState, useEffect } from 'react'

export function usePushNotifications() {
  const [permission, setPermission] = useState<NotificationPermission>('default')
  const [isStandalone, setIsStandalone] = useState(false)
  const [isSupported, setIsSupported] = useState(false)

  useEffect(() => {
    setIsStandalone(
      window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as { standalone?: boolean }).standalone === true,
    )
    setIsSupported('Notification' in window && 'serviceWorker' in navigator)
    if ('Notification' in window) {
      setPermission(Notification.permission)
    }
  }, [])

  async function requestPermissionAndSubscribe(): Promise<boolean> {
    if (!isSupported) return false

    const result = await Notification.requestPermission()
    setPermission(result)
    if (result !== 'granted') return false

    const reg = await navigator.serviceWorker.ready
    const existing = await reg.pushManager.getSubscription()
    if (existing) {
      await saveSubscription(existing)
      return true
    }

    const sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    })

    await saveSubscription(sub)
    return true
  }

  async function saveSubscription(sub: PushSubscription) {
    const json = sub.toJSON()
    await fetch('/api/push/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ endpoint: json.endpoint, keys: json.keys }),
    })
  }

  return { permission, isStandalone, isSupported, requestPermissionAndSubscribe }
}
