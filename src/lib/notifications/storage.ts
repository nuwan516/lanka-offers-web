import type {
  CreateLocalNotificationInput,
  LocalNotification,
  LocalNotificationsStore,
} from './types'
import {
  DISMISSED_RETENTION_MS,
  MAX_STORED_NOTIFICATIONS,
  NOTIFICATIONS_CHANGED_EVENT,
  NOTIFICATIONS_STORAGE_KEY,
} from './types'

const isBrowser = typeof window !== 'undefined'

function emptyStore(): LocalNotificationsStore {
  return { version: 1, items: [] }
}

function emitChange(): void {
  if (!isBrowser) return
  window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT))
}

function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `local_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
}

function sortNewestFirst(items: LocalNotification[]): LocalNotification[] {
  return [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

/**
 * Drop old dismissed rows and hard-cap to the newest MAX_STORED_NOTIFICATIONS.
 * Pure — returns same array reference when nothing changed.
 */
export function pruneNotifications(
  items: LocalNotification[],
  now = Date.now()
): LocalNotification[] {
  const cutoff = now - DISMISSED_RETENTION_MS
  const kept = items.filter((n) => {
    if (!n.dismissed) return true
    const t = new Date(n.createdAt).getTime()
    return Number.isFinite(t) && t >= cutoff
  })
  const trimmed = sortNewestFirst(kept).slice(0, MAX_STORED_NOTIFICATIONS)
  if (
    trimmed.length === items.length &&
    trimmed.every((n, i) => n.id === items[i]?.id && n.dismissed === items[i]?.dismissed)
  ) {
    return items
  }
  return trimmed
}

function readStore(): LocalNotificationsStore {
  if (!isBrowser) return emptyStore()
  try {
    const raw = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY)
    if (!raw) return emptyStore()
    const parsed = JSON.parse(raw) as LocalNotificationsStore
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.items)) {
      return emptyStore()
    }
    return parsed
  } catch {
    return emptyStore()
  }
}

function writeStore(store: LocalNotificationsStore, emit = true): void {
  if (!isBrowser) return
  try {
    const items = pruneNotifications(store.items)
    localStorage.setItem(
      NOTIFICATIONS_STORAGE_KEY,
      JSON.stringify({ version: 1, items } satisfies LocalNotificationsStore)
    )
    if (emit) emitChange()
  } catch {
    // Quota / private mode — fail soft
  }
}

/** Run once on app load: purge stale dismissed + enforce cap. */
export function maintainNotificationsStore(): void {
  const store = readStore()
  const pruned = pruneNotifications(store.items)
  if (pruned === store.items) return
  writeStore({ version: 1, items: pruned })
}

/** Active (non-dismissed) notifications, newest first. */
export function listNotifications(): LocalNotification[] {
  return sortNewestFirst(readStore().items.filter((n) => !n.dismissed))
}

export function getUnreadCount(): number {
  return listNotifications().filter((n) => !n.read).length
}

export function createNotification(input: CreateLocalNotificationInput): LocalNotification {
  const store = readStore()
  const id = input.id ?? newId()
  const existing = store.items.find((n) => n.id === id)
  if (existing) {
    const updated: LocalNotification = {
      ...existing,
      title: input.title,
      message: input.message,
      imageUrl: input.imageUrl ?? existing.imageUrl ?? null,
      offerId: input.offerId ?? existing.offerId,
      href: input.href ?? existing.href,
      type: input.type ?? existing.type,
      dismissed: false,
      read: false,
      createdAt: new Date().toISOString(),
    }
    store.items = [updated, ...store.items.filter((n) => n.id !== id)]
    writeStore(store)
    return updated
  }

  const item: LocalNotification = {
    id,
    type: input.type ?? 'deal_alert',
    title: input.title,
    message: input.message,
    imageUrl: input.imageUrl ?? null,
    offerId: input.offerId ?? null,
    href: input.href ?? null,
    createdAt: new Date().toISOString(),
    read: false,
    dismissed: false,
    source: input.source ?? 'local',
  }
  store.items = [item, ...store.items]
  writeStore(store)
  return item
}

/** Idempotent deal alert for an offer — one open alert per offer. */
export function createDealAlert(input: {
  offerId: string
  title: string
  message: string
}): LocalNotification {
  return createNotification({
    id: `deal_alert:${input.offerId}`,
    type: 'deal_alert',
    title: input.title,
    message: input.message,
    offerId: input.offerId,
    href: `/offers/${input.offerId}`,
    source: 'local',
  })
}

export function markNotificationRead(id: string): void {
  const store = readStore()
  let changed = false
  store.items = store.items.map((n) => {
    if (n.id !== id || n.read) return n
    changed = true
    return { ...n, read: true }
  })
  if (changed) writeStore(store)
}

export function markAllNotificationsRead(): void {
  const store = readStore()
  let changed = false
  store.items = store.items.map((n) => {
    if (n.dismissed || n.read) return n
    changed = true
    return { ...n, read: true }
  })
  if (changed) writeStore(store)
}

export function dismissNotification(id: string): void {
  const store = readStore()
  let changed = false
  store.items = store.items.map((n) => {
    if (n.id !== id || n.dismissed) return n
    changed = true
    return { ...n, dismissed: true, read: true }
  })
  if (changed) writeStore(store)
}

export function dismissAllNotifications(): void {
  const store = readStore()
  let changed = false
  store.items = store.items.map((n) => {
    if (n.dismissed) return n
    changed = true
    return { ...n, dismissed: true, read: true }
  })
  if (changed) writeStore(store)
}

/** Undo a removal: puts the given alerts back exactly as they were. */
export function restoreNotifications(previous: LocalNotification[]): void {
  const store = readStore()
  const ids = new Set(previous.map((n) => n.id))
  // Added back rather than edited in place: a removed alert past its retention is already gone.
  writeStore({ version: 1, items: [...previous, ...store.items.filter((n) => !ids.has(n.id))] })
}

function normalizeWebDeepLink(raw: string | null): { href: string | null; offerId: string | null } {
  if (!raw) return { href: null, offerId: null }
  const trimmed = raw.trim()
  if (!trimmed) return { href: null, offerId: null }
  const offerMatch = trimmed.match(/^\/offers?\/([^/?#]+)/i)
  if (offerMatch) {
    return { href: `/offers/${offerMatch[1]}`, offerId: offerMatch[1] }
  }
  return { href: trimmed.startsWith('/') ? trimmed : `/${trimmed}`, offerId: null }
}

/**
 * Merge admin/push notifications into local store.
 * Preserves local read/dismiss; adds new remote rows as unread alerts (or updates imageUrl).
 */
export function mergeRemoteNotifications(
  remote: Array<{
    id: string
    title: string
    body: string
    imageUrl?: string | null
    deepLink: string | null
    sentAt: string | null
  }>
): void {
  if (!remote.length) return
  const store = readStore()
  const byId = new Map(store.items.map((n) => [n.id, n]))
  let changed = false

  for (const r of remote) {
    const existing = byId.get(r.id)
    if (existing) {
      if (!existing.imageUrl && r.imageUrl) {
        existing.imageUrl = r.imageUrl
        changed = true
      }
      continue
    }
    // Removed alerts this old are no longer remembered, so an old campaign would keep coming back.
    if (r.sentAt && Date.now() - new Date(r.sentAt).getTime() > DISMISSED_RETENTION_MS) continue
    const { href, offerId } = normalizeWebDeepLink(r.deepLink)
    const item: LocalNotification = {
      id: r.id,
      type: offerId ? 'deal_alert' : 'system',
      title: r.title,
      message: r.body,
      imageUrl: r.imageUrl ?? null,
      offerId,
      href,
      createdAt: r.sentAt ?? new Date().toISOString(),
      read: false,
      dismissed: false,
      source: 'remote',
    }
    byId.set(item.id, item)
    store.items = [item, ...store.items]
    changed = true
  }

  if (changed) writeStore(store)
}

export function subscribeNotifications(listener: () => void): () => void {
  if (!isBrowser) return () => undefined
  const onStorage = (e: StorageEvent) => {
    if (e.key === NOTIFICATIONS_STORAGE_KEY || e.key === null) listener()
  }
  window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, listener)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, listener)
    window.removeEventListener('storage', onStorage)
  }
}
