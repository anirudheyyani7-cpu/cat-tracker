/**
 * CATalyse Service Worker
 * Handles push notifications and basic offline caching.
 * iOS requires notifications to be shown inside waitUntil() —
 * failing to do so will terminate the push subscription.
 */

const CACHE_NAME = 'catalyse-v1'
const OFFLINE_URLS = ['/', '/dashboard', '/timer']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(OFFLINE_URLS)).catch(() => {}),
  )
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))),
    ),
  )
  self.clients.claim()
})

self.addEventListener('fetch', (event) => {
  // Cache-first for navigation requests; network-first for API calls
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(() =>
        caches.match('/dashboard').then((r) => r ?? caches.match('/')),
      ),
    )
  }
})

/**
 * Push event handler.
 * MUST call showNotification() inside waitUntil() for iOS compatibility.
 */
self.addEventListener('push', (event) => {
  let data = { title: 'CATalyse', body: "Time to study!", url: '/' }
  try {
    if (event.data) data = event.data.json()
  } catch {}

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      data: { url: data.url },
      requireInteraction: false,
    }),
  )
})

/**
 * Notification click — opens the app to the correct page.
 */
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = event.notification.data?.url ?? '/'
  event.waitUntil(
    clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        const existing = clientList.find((c) => c.url.includes(url) && 'focus' in c)
        if (existing) return existing.focus()
        return clients.openWindow(url)
      }),
  )
})
