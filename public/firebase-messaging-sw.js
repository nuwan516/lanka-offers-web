/* eslint-disable no-undef */
/* Firebase messaging service worker for web push */
importScripts('https://www.gstatic.com/firebasejs/11.6.0/firebase-app-compat.js')
importScripts('https://www.gstatic.com/firebasejs/11.6.0/firebase-messaging-compat.js')

firebase.initializeApp({
  apiKey: 'AIzaSyAZq1v8ZLTLhOjkeoL_4WvC7Z-ui_8yOug',
  authDomain: 'lanka-offers.firebaseapp.com',
  projectId: 'lanka-offers',
  storageBucket: 'lanka-offers.firebasestorage.app',
  messagingSenderId: '438377891704',
  appId: '1:438377891704:web:760064d249ff5f8090aa8d',
})

const messaging = firebase.messaging()

function normalizeTargetPath(raw) {
  if (!raw || typeof raw !== 'string') return '/'
  const trimmed = raw.trim()
  if (!trimmed) return '/'
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed
  const offerMatch = trimmed.match(/^\/offers?\/([^/?#]+)/i)
  if (offerMatch) return `/offers/${offerMatch[1]}`
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`
}

messaging.onBackgroundMessage((payload) => {
  const title = payload.notification?.title || 'Lanka Offers'
  const image = payload.notification?.image || payload.data?.imageUrl || undefined
  const deepLink = normalizeTargetPath(payload.data?.deepLink || payload.fcmOptions?.link || '/')
  const options = {
    body: payload.notification?.body || '',
    icon: '/logo.svg',
    badge: '/logo.svg',
    ...(image ? { image } : {}),
    data: {
      ...(payload.data || {}),
      deepLink,
    },
  }
  self.registration.showNotification(title, options)
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const targetPath = normalizeTargetPath(event.notification?.data?.deepLink || '/')
  const targetUrl = targetPath.startsWith('http')
    ? targetPath
    : new URL(targetPath, self.location.origin).href

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url.startsWith(self.location.origin) && 'focus' in client) {
          client.focus()
          if ('navigate' in client) {
            return client.navigate(targetUrl)
          }
          return client
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl)
      }
      return undefined
    })
  )
})
