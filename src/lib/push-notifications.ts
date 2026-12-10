'use client'

import { getToken } from 'firebase/messaging'
import { FIREBASE_VAPID_KEY, getFirebaseMessaging } from '@/lib/firebase'
import { registerDevice } from '@/services/api/notifications'

const TOPICS_KEY = 'lanka-offers-push-topics'

export function buildTopicsFromLocalPrefs(): string[] {
  if (typeof window === 'undefined') return ['audience_all']
  try {
    const raw = localStorage.getItem(TOPICS_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as string[]
      if (Array.isArray(parsed) && parsed.length) return parsed
    }
  } catch {
    // ignore
  }
  return ['audience_all']
}

export function canPromptWebPush(): boolean {
  if (typeof window === 'undefined' || !('Notification' in window)) return false
  if (!FIREBASE_VAPID_KEY) return false
  return Notification.permission === 'default'
}

/**
 * Silently refresh FCM registration only if the user already granted permission.
 * Never triggers a browser permission popup on page load.
 */
export async function syncExistingWebPush(): Promise<string | null> {
  if (typeof window === 'undefined' || !('Notification' in window)) return null
  if (!FIREBASE_VAPID_KEY || Notification.permission !== 'granted') return null
  return enableWebPush()
}

/**
 * User-initiated opt-in for push notifications (call from a button click).
 * Never blocks browsing — returns null when unsupported or denied.
 */
export async function enableWebPush(): Promise<string | null> {
  if (typeof window === 'undefined' || !('Notification' in window)) return null
  if (!FIREBASE_VAPID_KEY) return null

  const permission =
    Notification.permission === 'granted'
      ? 'granted'
      : await Notification.requestPermission()
  if (permission !== 'granted') return null

  const messaging = await getFirebaseMessaging()
  if (!messaging) return null

  const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js')
  const token = await getToken(messaging, {
    vapidKey: FIREBASE_VAPID_KEY,
    serviceWorkerRegistration: registration,
  })
  if (!token) return null

  await registerDevice({
    token,
    platform: 'web',
    topics: buildTopicsFromLocalPrefs(),
    locale: navigator.language?.slice(0, 8) || 'en',
  })
  return token
}
