'use client'

import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react'

import {
  createDealAlert,
  dismissAllNotifications,
  dismissNotification,
  getUnreadCount,
  listNotifications,
  maintainNotificationsStore,
  markAllNotificationsRead,
  markNotificationRead,
  mergeRemoteNotifications,
  NOTIFICATIONS_STORAGE_KEY,
  subscribeNotifications,
  type LocalNotification,
} from '@/lib/notifications'
import { fetchNotifications } from '@/services/api/notifications'

/** Cache snapshots so useSyncExternalStore does not loop on new array identity. */
let cachedRaw: string | null | undefined
let cachedItems: LocalNotification[] = []
let cachedUnread = 0
let maintained = false

function ensureMaintained(): void {
  if (maintained || typeof window === 'undefined') return
  maintained = true
  maintainNotificationsStore()
}

function readSnapshot(): LocalNotification[] {
  ensureMaintained()
  if (typeof window === 'undefined') return cachedItems
  let raw: string | null = null
  try {
    raw = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY)
  } catch {
    raw = null
  }
  if (raw === cachedRaw) return cachedItems
  cachedRaw = raw
  cachedItems = listNotifications()
  cachedUnread = cachedItems.reduce((n, item) => n + (item.read ? 0 : 1), 0)
  return cachedItems
}

function readUnreadSnapshot(): number {
  readSnapshot()
  return cachedUnread
}

function getServerSnapshot(): LocalNotification[] {
  return cachedItems
}

function getServerUnreadSnapshot(): number {
  return 0
}

/** Unread badge only — avoids re-rendering the drawer list when count alone is needed. */
export function useUnreadNotificationCount(): number {
  return useSyncExternalStore(subscribeNotifications, readUnreadSnapshot, getServerUnreadSnapshot)
}

/**
 * Local-first notifications. Survives refresh via localStorage.
 * Optionally merges admin push campaigns into the same inbox.
 */
export function useNotifications() {
  const items = useSyncExternalStore(subscribeNotifications, readSnapshot, getServerSnapshot)
  const unreadCount = useSyncExternalStore(
    subscribeNotifications,
    readUnreadSnapshot,
    getServerUnreadSnapshot
  )
  const remoteStarted = useRef(false)

  // Remote alerts are a bonus on top of the local inbox. A cancelled fetch (the panel
  // closed), being offline, or an API without this endpoint leaves the local list as is
  // instead of surfacing as an unhandled error.
  const refreshRemote = useCallback(async (signal?: AbortSignal) => {
    try {
      const remote = await fetchNotifications(signal)
      if (signal?.aborted) return
      mergeRemoteNotifications(
        remote.map((n) => ({
          id: n.id,
          title: n.title,
          body: n.body,
          imageUrl: n.imageUrl,
          deepLink: n.deepLink,
          sentAt: n.sentAt,
        }))
      )
    } catch {
      /* best effort */
    }
  }, [])

  useEffect(() => {
    if (remoteStarted.current) return
    remoteStarted.current = true
    const controller = new AbortController()
    void refreshRemote(controller.signal)
    return () => controller.abort()
  }, [refreshRemote])

  return {
    items,
    unreadCount,
    markRead: markNotificationRead,
    markAllRead: markAllNotificationsRead,
    dismiss: dismissNotification,
    dismissAll: dismissAllNotifications,
    addDealAlert: createDealAlert,
    refreshRemote,
    getUnreadCount,
  }
}
