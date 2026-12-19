/**
 * Local-first Deals Alerts / notifications (Stage 1 — no accounts).
 * Shape is sync-friendly for a future backend when accounts arrive.
 */

export const LOCAL_NOTIFICATION_TYPES = ['deal_alert', 'system', 'nearby'] as const
export type LocalNotificationType = (typeof LOCAL_NOTIFICATION_TYPES)[number]

export type NotificationSource = 'local' | 'remote'

export interface LocalNotification {
  id: string
  type: LocalNotificationType
  title: string
  message: string
  /** Optional rich offer / flyer image URL. */
  imageUrl?: string | null
  /** Linked offer when this is a deal alert. */
  offerId: string | null
  /** In-app path, e.g. `/offers/{id}`. */
  href: string | null
  createdAt: string
  read: boolean
  dismissed: boolean
  source: NotificationSource
}

export interface CreateLocalNotificationInput {
  type?: LocalNotificationType
  title: string
  message: string
  imageUrl?: string | null
  offerId?: string | null
  href?: string | null
  source?: NotificationSource
  /** Stable id for remote merges / idempotent deal alerts. */
  id?: string
}

export interface LocalNotificationsStore {
  version: 1
  items: LocalNotification[]
}

export const NOTIFICATIONS_STORAGE_KEY = 'lanka_offers_notifications_v1'
export const NOTIFICATIONS_CHANGED_EVENT = 'lanka-offers-notifications-changed'
/** Hard cap on stored rows (active + dismissed retained for short cleanup window). */
export const MAX_STORED_NOTIFICATIONS = 50
/** Drop dismissed rows older than this on load. */
export const DISMISSED_RETENTION_MS = 30 * 24 * 60 * 60 * 1000
