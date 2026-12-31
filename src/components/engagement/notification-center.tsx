'use client'

import Link from 'next/link'
import { Bell, BellRing, CheckCheck, Info, MapPin, Tag, Trash2, X } from 'lucide-react'
import { memo, useEffect, useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { useNotifications, useUnreadNotificationCount } from '@/hooks/use-notifications'
import { useI18n } from '@/i18n'
import { groupByAge, type LocalNotification } from '@/lib/notifications'
import {
  canPromptWebPush,
  enableWebPush,
  FOREGROUND_PUSH_EVENT,
  syncExistingWebPush,
  type ForegroundPushDetail,
} from '@/lib/push-notifications'
import { cn } from '@/lib/utils'

const TYPE = {
  deal_alert: { icon: Tag, label: 'notifications.type.dealAlert', tone: 'bg-accent text-accent-foreground' },
  nearby: { icon: MapPin, label: 'notifications.type.nearby', tone: 'bg-success-soft text-success' },
  system: { icon: Info, label: 'notifications.type.system', tone: 'bg-primary-soft text-primary' },
} as const

const UNDO_MS = 6000

function formatRelativeTime(iso: string, locale: string): string {
  const then = new Date(iso).getTime()
  if (!Number.isFinite(then)) return ''
  const diffSec = Math.round((then - Date.now()) / 1000)
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  const abs = Math.abs(diffSec)
  if (abs < 60) return rtf.format(diffSec, 'second')
  const diffMin = Math.round(diffSec / 60)
  if (Math.abs(diffMin) < 60) return rtf.format(diffMin, 'minute')
  const diffHour = Math.round(diffMin / 60)
  if (Math.abs(diffHour) < 24) return rtf.format(diffHour, 'hour')
  const diffDay = Math.round(diffHour / 24)
  if (Math.abs(diffDay) < 30) return rtf.format(diffDay, 'day')
  return new Date(iso).toLocaleDateString(locale)
}

/** Only trust same-app paths on remote notifications; bare hosts go home. */
function normalizeHref(raw: string | null): string | null {
  if (!raw) return null
  const trimmed = raw.trim()
  if (!trimmed) return null
  const m = trimmed.match(/^\/offers?\/([^/?#]+)/i)
  if (m) return `/offers/${m[1]}`
  return trimmed.startsWith('/') ? trimmed : '/'
}

/** The alert's picture, or an icon for its type when there is none (or it fails to load). */
function AlertPicture({ type, imageUrl }: { type: LocalNotification['type']; imageUrl?: string | null }) {
  const [failed, setFailed] = useState(false)
  const { icon: Icon, tone } = TYPE[type] ?? TYPE.system
  return (
    <span
      className={cn('flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-md', tone)}
      aria-hidden="true"
    >
      {imageUrl && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageUrl} alt="" onError={() => setFailed(true)} className="h-full w-full bg-white object-contain" />
      ) : (
        <Icon className="size-5" />
      )}
    </span>
  )
}

const NotificationBell = memo(function NotificationBell({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { t } = useI18n()
  const unreadCount = useUnreadNotificationCount()
  const badge = unreadCount > 0 ? (unreadCount > 9 ? '9+' : String(unreadCount)) : null

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative rounded-md text-foreground/80 hover:bg-primary-soft hover:text-primary"
          aria-label={
            badge
              ? t('notifications.bellWithCount', { count: unreadCount })
              : t('notifications.bell')
          }
        >
          {/* A new key replays the swing each time the count changes. */}
          <Bell key={unreadCount} className={cn('size-[1.125rem]', badge && 'bell-ring')} aria-hidden="true" />
          {badge ? (
            <span
              aria-hidden="true"
              className="absolute top-0.5 right-0.5 flex h-[1.125rem] min-w-[1.125rem] items-center justify-center rounded-full bg-primary-fill px-1 text-[10px] font-bold text-primary-fill-foreground ring-2 ring-background"
            >
              {badge}
            </span>
          ) : null}
        </Button>
      </SheetTrigger>
      <SheetContent side="right" closeLabel={t('common.close')} className="w-full gap-0 p-0 sm:max-w-md">
        {open ? <NotificationPanel onClose={() => onOpenChange(false)} /> : null}
      </SheetContent>
    </Sheet>
  )
})

function NotificationPanel({ onClose }: { onClose: () => void }) {
  const { t } = useI18n()
  const { items, unreadCount, markRead, markAllRead, dismiss, dismissAll, restore } =
    useNotifications()
  const [pushOptInVisible, setPushOptInVisible] = useState(() => canPromptWebPush())
  const [enablingPush, setEnablingPush] = useState(false)
  const [unreadOnly, setUnreadOnly] = useState(false)
  /** What the last removal took away, while it can still be undone. */
  const [removed, setRemoved] = useState<LocalNotification[]>([])

  useEffect(() => {
    if (removed.length === 0) return
    const timer = window.setTimeout(() => setRemoved([]), UNDO_MS)
    return () => window.clearTimeout(timer)
  }, [removed])

  const groups = useMemo(
    () => groupByAge(unreadOnly ? items.filter((n) => !n.read) : items),
    [items, unreadOnly]
  )

  const onEnablePush = async () => {
    setEnablingPush(true)
    try {
      await enableWebPush()
      setPushOptInVisible(canPromptWebPush())
    } finally {
      setEnablingPush(false)
    }
  }

  return (
    <>
      {/* Right padding keeps the title clear of the sheet's close button. */}
      <header className="space-y-1 px-5 pt-5 pr-14">
        <div className="flex items-baseline gap-2.5">
          <SheetTitle className="font-display text-xl font-bold">{t('notifications.title')}</SheetTitle>
          {unreadCount > 0 ? (
            <span className="text-sm font-semibold text-primary">
              {t('notifications.newCount', { count: unreadCount })}
            </span>
          ) : null}
        </div>
        <SheetDescription>{t('notifications.subtitle')}</SheetDescription>
      </header>

      <div className="mt-3 flex items-center border-b border-border pr-3 pl-5">
        {items.length > 0 ? (
          <>
            {[false, true].map((unread) => (
              <button
                key={String(unread)}
                type="button"
                aria-pressed={unreadOnly === unread}
                onClick={() => setUnreadOnly(unread)}
                className={cn(
                  'relative mr-6 h-11 cursor-pointer text-sm font-semibold transition-colors',
                  'after:absolute after:inset-x-0 after:-bottom-px after:h-[3px] after:origin-left after:bg-primary-fill after:transition-transform after:duration-300',
                  unreadOnly === unread
                    ? 'text-foreground after:scale-x-100'
                    : 'text-muted-foreground after:scale-x-0 hover:text-foreground'
                )}
              >
                {t(unread ? 'notifications.unread' : 'common.all')}
              </button>
            ))}
            <span className="ml-auto flex">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                title={t('notifications.markAllRead')}
                aria-label={t('notifications.markAllRead')}
                disabled={unreadCount === 0}
                onClick={() => markAllRead()}
              >
                <CheckCheck className="size-4" aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                title={t('notifications.clearAll')}
                aria-label={t('notifications.clearAll')}
                onClick={() => {
                  setRemoved(items)
                  dismissAll()
                }}
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </Button>
            </span>
          </>
        ) : null}
      </div>

      <div className="flex-1 overflow-y-auto">
        {groups.length === 0 ? (
          <NotificationsEmpty allRead={unreadOnly && items.length > 0} onClose={onClose} />
        ) : (
          groups.map((group) => (
            <section key={group.age} aria-labelledby={`alerts-${group.age}`}>
              <h3
                id={`alerts-${group.age}`}
                className="sticky top-0 z-10 bg-surface px-5 py-2 text-xs font-bold text-muted-foreground"
              >
                {t(`notifications.${group.age}`)}
              </h3>
              <ul className="divide-y divide-border">
                {group.items.map((n) => (
                  <NotificationRow
                    key={n.id}
                    item={n}
                    onOpen={() => {
                      if (!n.read) markRead(n.id)
                      if (n.href) onClose()
                    }}
                    onDismiss={() => {
                      setRemoved([n])
                      dismiss(n.id)
                    }}
                  />
                ))}
              </ul>
            </section>
          ))
        )}
      </div>

      <div role="status">
        {removed.length > 0 ? (
          <div className="fade-in mx-4 mb-4 flex items-center justify-between gap-3 rounded-md bg-foreground py-1.5 pr-1.5 pl-4 text-sm text-background">
            {t(removed.length > 1 ? 'notifications.cleared' : 'notifications.removed')}
            <button
              type="button"
              onClick={() => {
                restore(removed)
                setRemoved([])
              }}
              className="h-9 cursor-pointer rounded-md px-3 font-bold underline-offset-4 hover:underline"
            >
              {t('notifications.undo')}
            </button>
          </div>
        ) : null}
      </div>

      {pushOptInVisible ? (
        <div className="flex items-center gap-3 border-t border-border bg-accent-soft px-5 py-4">
          <BellRing className="size-5 shrink-0" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold">{t('notifications.push.title')}</p>
            <p className="text-xs leading-relaxed text-foreground/75">{t('notifications.push.body')}</p>
          </div>
          <Button type="button" size="sm" className="shrink-0" disabled={enablingPush} onClick={() => void onEnablePush()}>
            {enablingPush ? t('notifications.push.enabling') : t('notifications.push.enable')}
          </Button>
        </div>
      ) : null}
    </>
  )
}

function NotificationRow({
  item: n,
  onOpen,
  onDismiss,
}: {
  item: LocalNotification
  onOpen: () => void
  onDismiss: () => void
}) {
  const { t, lang } = useI18n()
  const href = normalizeHref(n.href)
  // Covers the row, so the whole row opens the alert while Remove stays a separate control.
  const openClass = 'text-left outline-none after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring'

  return (
    <li className="relative flex gap-3.5 py-4 pr-3 pl-5 transition-colors hover:bg-muted">
      {n.read ? null : <span className="absolute inset-y-0 left-0 w-1 bg-primary-fill" aria-hidden="true" />}
      <AlertPicture type={n.type} imageUrl={n.imageUrl} />
      <div className="min-w-0 flex-1">
        <p className={cn('line-clamp-2 text-sm leading-snug break-words', n.read ? 'font-medium' : 'font-bold')}>
          {href ? (
            <Link href={href} onClick={onOpen} className={openClass}>
              {n.title}
            </Link>
          ) : (
            <button type="button" onClick={onOpen} className={cn(openClass, 'cursor-pointer')}>
              {n.title}
            </button>
          )}
          {n.read ? null : <span className="sr-only"> ({t('notifications.unread')})</span>}
        </p>
        <p className="mt-0.5 line-clamp-2 text-sm leading-snug break-words text-muted-foreground">{n.message}</p>
        <p className="mt-1.5 text-xs text-muted-foreground">
          {t((TYPE[n.type] ?? TYPE.system).label)} · {formatRelativeTime(n.createdAt, lang)}
        </p>
      </div>
      <button
        type="button"
        className="relative z-[1] -mt-1.5 inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
        aria-label={t('notifications.dismiss')}
        onClick={onDismiss}
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </li>
  )
}

function NotificationsEmpty({ allRead, onClose }: { allRead: boolean; onClose: () => void }) {
  const { t } = useI18n()
  return (
    <div className="flex flex-col items-center px-8 py-14 text-center" role="status">
      {/* A faint stack of alerts waiting to be filled. */}
      <div className="relative mb-7 h-28 w-56" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="absolute inset-x-0 flex h-16 items-center gap-3 rounded-lg border border-border bg-card px-3 shadow-card"
            style={{ top: `${i * 1.25}rem`, transform: `scale(${0.84 + i * 0.08})`, opacity: 0.45 + i * 0.275 }}
          >
            <span className="flex size-10 items-center justify-center rounded-md bg-accent text-accent-foreground">
              {i === 2 ? allRead ? <CheckCheck className="size-5" /> : <Bell className="size-5" /> : null}
            </span>
            <span className="flex-1 space-y-2">
              <span className="block h-2 w-4/5 rounded-sm bg-foreground/15" />
              <span className="block h-2 w-1/2 rounded-sm bg-foreground/10" />
            </span>
          </div>
        ))}
      </div>
      <p className="font-display text-lg font-bold">
        {t(allRead ? 'notifications.allRead' : 'notifications.empty')}
      </p>
      {allRead ? null : (
        <>
          <p className="mt-1 max-w-xs text-sm leading-relaxed text-muted-foreground">{t('notifications.emptyHint')}</p>
          <Button asChild variant="outline" className="mt-5">
            <Link href="/explore" onClick={onClose}>
              {t('notifications.browse')}
            </Link>
          </Button>
        </>
      )}
    </div>
  )
}

/** Alert for a push that arrives while the site is open. Hover or focus holds it on screen. */
function ForegroundPushToast() {
  const { t } = useI18n()
  const [toast, setToast] = useState<ForegroundPushDetail | null>(null)

  useEffect(() => {
    const onPush = (event: Event) => {
      const detail = (event as CustomEvent<ForegroundPushDetail>).detail
      if (detail) setToast(detail)
    }
    window.addEventListener(FOREGROUND_PUSH_EVENT, onPush)
    return () => window.removeEventListener(FOREGROUND_PUSH_EVENT, onPush)
  }, [])

  if (!toast) return null
  const href = normalizeHref(toast.deepLink)

  return (
    <div
      key={toast.id}
      role="status"
      className="toast-in fixed inset-x-3 top-3 z-50 overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-elevated sm:left-auto sm:w-96 md:top-20 md:right-6"
    >
      <div className="flex gap-3.5 p-3.5">
        <AlertPicture type={href?.startsWith('/offers/') ? 'deal_alert' : 'system'} imageUrl={toast.imageUrl} />
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-sm leading-snug font-bold">{toast.title}</p>
          {toast.body ? <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">{toast.body}</p> : null}
          {href ? (
            <Link
              href={href}
              onClick={() => setToast(null)}
              className="mt-2 inline-block text-sm font-bold text-primary underline-offset-4 hover:underline"
            >
              {t(href.startsWith('/offers/') ? 'offer.viewOffer' : 'notifications.open')}
            </Link>
          ) : null}
        </div>
        <button
          type="button"
          aria-label={t('common.close')}
          onClick={() => setToast(null)}
          className="-mt-1.5 -mr-1.5 inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
      <span className="toast-time block h-[3px] bg-accent" aria-hidden="true" onAnimationEnd={() => setToast(null)} />
    </div>
  )
}

export function NotificationCenter() {
  const [open, setOpen] = useState(false)
  // Loads new alerts with the page, so the bell shows its count before it is opened.
  useNotifications()

  useEffect(() => {
    void syncExistingWebPush().catch(() => null)
  }, [])

  return (
    <>
      <NotificationBell open={open} onOpenChange={setOpen} />
      <ForegroundPushToast />
    </>
  )
}
