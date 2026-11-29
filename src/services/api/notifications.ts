import { apiFetch, ApiError } from './client'

export interface PublicNotification {
  id: string
  title: string
  body: string
  imageUrl: string | null
  deepLink: string | null
  audienceType: 'all' | 'banks' | 'categories'
  audienceValues: string[]
  sentAt: string | null
  read: boolean
}

export interface NotificationsResponse {
  items: PublicNotification[]
  total: number
}

const DEVICE_TOKEN_KEY = 'lanka-offers-fcm-token'

export function getStoredDeviceToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem(DEVICE_TOKEN_KEY)
}

export function storeDeviceToken(token: string): void {
  localStorage.setItem(DEVICE_TOKEN_KEY, token)
}

export async function fetchNotifications(signal?: AbortSignal): Promise<PublicNotification[]> {
  try {
    const token = getStoredDeviceToken()
    const result = await apiFetch<NotificationsResponse>('/api/notifications', {
      signal,
      timeoutMs: 8_000,
      headers: token ? { 'X-Device-Token': token } : undefined,
    })
    return result?.items ?? []
  } catch (err) {
    if (signal?.aborted) throw err
    if (err instanceof ApiError && err.status === 404) return []
    return []
  }
}

export async function markNotificationRead(id: string): Promise<void> {
  const token = getStoredDeviceToken()
  if (!token) return
  try {
    await apiFetch<void>(`/api/notifications/${id}/read`, {
      method: 'POST',
      headers: { 'X-Device-Token': token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
      timeoutMs: 8_000,
    })
  } catch {
    // soft-fail
  }
}

export async function registerDevice(input: {
  token: string
  platform: 'web' | 'android' | 'ios'
  topics?: string[]
  locale?: string
}): Promise<void> {
  storeDeviceToken(input.token)
  await apiFetch('/api/devices/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
    timeoutMs: 8_000,
  })
}
